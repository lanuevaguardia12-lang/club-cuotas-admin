import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRuntime } from "./runtime.mjs";
const id = randomUUID(),
  quotas = [
    { period: "2026-10", amountCents: 5000000 },
    { period: "2026-11", amountCents: 5000000 },
  ];
function setup({
  transferText = () => "Transferencia enviada\n$ 100.000",
  role = "player",
  uploadFails = false,
  failUploadAt,
  payableQuotas = quotas,
  commitUncertain = false,
  quoteFails = false,
  mocks = {},
} = {}) {
  const records = new Map(),
    calls = { uploads: 0, removes: 0, registers: 0, downloads: 0 };
  const user = role ? { id: "user-ana", role, playerId: "ana", name: "Ana" } : null;
  const runtime = createRuntime({
    mocks: {
      ...mocks,
      "@/services/payment-verification/read-receipt.mjs": { readReceipt: transferText },
      "@/lib/auth/session": { getCurrentUser: async () => user },
      "@/services/database/payment-receipts-store": {
        PaymentReceiptsStore: class {
          async find(id) {
            return records.get(id) ?? null;
          }
        },
      },
      "@/services/storage/payment-receipts": {
        async uploadPaymentReceipt() {
          calls.uploads++;
          if (uploadFails || calls.uploads === failUploadAt)
            throw new Error("No se pudo guardar el comprobante. Intentá nuevamente.");
        },
        async removePaymentReceipt() {
          calls.removes++;
        },
        async downloadPaymentReceipt() {
          calls.downloads++;
          return new Blob(["%PDF-1.4"], { type: "application/pdf" });
        },
      },
      "@/services/data-service": {
        getDataService: () => ({
          async getPlayerPaymentData() {
            return {
              playerId: "ana",
              playerName: "Ana Pérez",
              quotas: payableQuotas,
              totalDebtCents: 10000000,
              undefinedPeriods: [],
            };
          },
          async registerPlayerPayment(actor, input) {
            calls.registers++;
            assert.equal(actor.id, "user-ana");
            assert.equal("playerId" in input, false);
            if (quoteFails)
              throw new Error("Las cuotas cambiaron o alguna ya está pagada.");
            const record = {
              id: input.id,
              userId: actor.id,
              playerId: "ana",
              playerName: "Ana Pérez",
              totalCents: input.expectedQuotas.reduce((sum, q) => sum + q.amountCents, 0),
              createdAt: "2026-11-24",
              quotas: input.expectedQuotas,
              ...input.receipt,
            };
            records.set(input.id, record);
            if (commitUncertain) throw new Error("connection lost after commit");
            return record;
          },
        }),
      },
    },
  });
  const route = runtime.load("app/api/player-payments/route.ts");
  const download = runtime.load("app/api/payment-receipts/[id]/route.ts");
  function request({
    origin = "https://club.test",
    expectedQuotas = payableQuotas,
    bytes = "%PDF-1.4\nreceipt",
    mime = "application/pdf",
    attachments = [bytes],
    paymentMethod = "transferencia",
  } = {}) {
    const form = new FormData();
    form.set(
      "payload",
      JSON.stringify({ id, expectedQuotas, paymentMethod, playerId: "victim" }),
    );
    for (const content of attachments)
      form.append("receipt", new File([content], "comprobante.pdf", { type: mime }));
    return new Request("https://club.test/api/player-payments", {
      method: "POST",
      headers: { Origin: origin },
      body: form,
    });
  }
  return { route, download, records, calls, request, user };
}
test("manual payment endpoint derives the player from the session and returns one private receipt across retries", async () => {
  const x = setup();
  let response = await x.route.POST(x.request());
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.totalCents, 10000000);
  assert.deepEqual(data.periods, ["2026-10", "2026-11"]);
  assert.ok(data.receiptUrl.startsWith("/api/payment-receipts/"));
  assert.equal(x.calls.registers, 1);
  response = await x.route.POST(x.request());
  assert.equal(response.status, 200);
  assert.equal(x.calls.registers, 1);
  assert.equal(x.calls.uploads, 1);
  const record = x.records.get(id);
  assert.equal(record.playerId, "ana");
  assert.equal(record.userId, "user-ana");
  assert.equal(record.bucket, "club-payment-receipts");
  assert.match(record.objectPath, /^[a-f0-9]{32}\/[a-f0-9-]{36}\.pdf$/);
});
test("receipt endpoints deny cross-player access, unauthorized roles and cross-origin submissions", async () => {
  for (const role of [null, "fan", "coach", "admin", "treasurer"]) {
    const x = setup({ role });
    assert.equal((await x.route.POST(x.request())).status, 403);
    assert.equal(x.calls.uploads, 0);
  }
  const x = setup();
  assert.equal(
    (await x.route.POST(x.request({ origin: "https://other.test" }))).status,
    403,
  );
  assert.equal(x.calls.uploads, 0);
  x.records.set(id, { id, userId: "other-user", objectPath: "private.pdf" });
  assert.equal(
    (
      await x.download.GET(new Request("https://club.test"), {
        params: Promise.resolve({ id }),
      })
    ).status,
    404,
  );
  assert.equal(x.calls.downloads, 0);
});
test("invalid receipt bytes and stale totals are rejected before uploading", async () => {
  const x = setup();
  assert.equal(
    (await x.route.POST(x.request({ bytes: "<html>fake PDF</html>" }))).status,
    400,
  );
  assert.equal(
    (
      await x.route.POST(
        x.request({ expectedQuotas: [{ period: "2026-10", amountCents: 1 }] }),
      )
    ).status,
    400,
  );
  assert.equal(x.calls.uploads, 0);
  assert.equal(x.calls.registers, 0);
});
test("upload and quote failures leave fees untouched and clean up uncommitted objects", async () => {
  const upload = setup({ uploadFails: true });
  assert.equal((await upload.route.POST(upload.request())).status, 400);
  assert.equal(upload.calls.registers, 0);
  const quote = setup({ quoteFails: true });
  assert.equal((await quote.route.POST(quote.request())).status, 400);
  assert.equal(quote.records.size, 0);
  assert.equal(quote.calls.removes, 1);
});
test("an uncertain commit is recovered without deleting the committed receipt", async () => {
  const x = setup({ commitUncertain: true });
  const response = await x.route.POST(x.request());
  assert.equal(response.status, 200);
  assert.equal(x.records.size, 1);
  assert.equal(x.calls.removes, 0);
});
test("owners and payment administrators can download private receipts with no-cache headers", async () => {
  for (const role of ["player", "admin", "treasurer"]) {
    const x = setup({ role });
    x.records.set(id, {
      id,
      userId: role === "player" ? "user-ana" : "other",
      objectPath: "private.pdf",
      mimeType: "application/pdf",
      fileName: "comprobante.pdf",
    });
    const response = await x.download.GET(new Request("https://club.test"), {
      params: Promise.resolve({ id }),
    });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.match(response.headers.get("content-disposition"), /^attachment;/);
    assert.equal(x.calls.downloads, 1);
  }
});

const firstProof = "%PDF-1.4 A",
  secondProof = "%PDF-1.4 B";
function splitPayment(totalPesos, options = {}) {
  return setup({
    transferText: () => "Transferiste\n$ 5.000",
    payableQuotas: [{ period: "2026-10", amountCents: totalPesos * 100 }],
    ...options,
  });
}

test("un primer comprobante parcial se conserva y el segundo completa el pago", async () => {
  const x = splitPayment(10000);
  const first = await x.route.POST(x.request({ bytes: firstProof }));
  assert.equal(first.status, 400);
  assert.match((await first.json()).error, /agregar un segundo comprobante/);
  assert.equal(x.calls.uploads, 0);
  const submitted = await x.route.POST(
    x.request({ attachments: [firstProof, secondProof] }),
  );
  assert.equal(submitted.status, 200);
  const data = await submitted.json();
  assert.equal(data.totalCents, 1000000);
  assert.equal(data.hasSecondReceipt, true);
  const record = x.records.get(id);
  assert.notEqual(record.objectPath, record.secondReceipt.objectPath);
  const download = await x.download.GET(
    new Request("https://club.test" + data.receiptUrl + "?file=2"),
    { params: Promise.resolve({ id }) },
  );
  assert.equal(download.status, 200);
  assert.equal(
    (await x.route.POST(x.request({ attachments: [secondProof, firstProof] }))).status,
    200,
  );
  assert.equal((await x.route.POST(x.request({ bytes: firstProof }))).status, 400);
  assert.equal(x.calls.uploads, 2);
  assert.equal(x.calls.registers, 1);
});

test("dos transferencias de $5.000 para una cuota de $5.000 abonan solo esa cuota", async () => {
  const x = splitPayment(5000);
  assert.equal(
    (await x.route.POST(x.request({ attachments: [firstProof, secondProof] }))).status,
    200,
  );
  assert.equal(x.records.get(id).transferAmountCents, 1000000);
  assert.equal(x.records.get(id).totalCents, 500000);
});

test("dos insuficientes, un duplicado y tres archivos se rechazan antes de guardar", async () => {
  const x = splitPayment(15000);
  for (const [attachments, expected] of [
    [[firstProof, secondProof], /suma de los dos/],
    [[firstProof, firstProof], /ya está adjunto/],
    [[firstProof, secondProof, "%PDF-1.4 C"], /uno o dos/],
  ]) {
    const response = await x.route.POST(x.request({ attachments }));
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, expected);
  }
  assert.equal(x.calls.registers, 0);
  assert.equal(x.calls.uploads, 0);
});

test("un fallo en la segunda carga limpia ambos destinos sin registrar el pago", async () => {
  const x = splitPayment(10000, { failUploadAt: 2 });
  assert.equal(
    (await x.route.POST(x.request({ attachments: [firstProof, secondProof] }))).status,
    400,
  );
  assert.equal(x.calls.removes, 2);
  assert.equal(x.calls.registers, 0);
});
test("un importe ambiguo o ilegible no registra pagos", async () => {
  for (const text of [
    "Transferiste",
    "Transferiste\n$ 10.000\n$ 120.000",
    "Transferencia pendiente\n$ 120.000",
  ]) {
    const x = setup({ transferText: () => text });
    assert.equal((await x.route.POST(x.request())).status, 400);
    assert.equal(x.calls.registers, 0);
  }
});

test("un fallo al actualizar una página no invalida el pago ni impide refrescar las demás", async () => {
  const pages = [],
    events = [];
  const x = setup({
    mocks: {
      "next/cache": {
        revalidatePath(page) {
          pages.push(page);
          if (page === "/mi-cuota") throw new Error("cache");
        },
      },
      "@/lib/log-server-error": {
        logServerError(event) {
          events.push(event);
        },
      },
    },
  });
  const result = await x.route.POST(x.request());
  assert.equal(result.status, 200);
  assert.equal(x.calls.registers, 1);
  assert.equal(x.calls.removes, 0);
  assert.ok(pages.includes("/cash-flow"));
  assert.deepEqual(events, ["player-payment.refresh_failed"]);
});

test("el formulario envía la captura de $368,42 y la API verifica el importe en centavos", async () => {
  const payableQuotas = [{ period: "2026-10", amountCents: 36842 }];
  const x = setup({
    payableQuotas,
    transferText: () => "Comprobante de transferencia\n$ 368,42",
  });
  const { submitPayment } = createRuntime({
    fetchImpl: (url, options) =>
      x.route.POST(
        new Request(new URL(url, "https://club.test"), {
          ...options,
          headers: { origin: "https://club.test" },
        }),
      ),
  }).load("lib/player-payment/submit-payment.ts");
  const png = new File(
    [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4])],
    "captura.png",
    { type: "image/png" },
  );
  const input = {
    id,
    playerName: "Ana",
    paymentMethod: "transferencia",
    quotas: payableQuotas,
    total: 36842,
    files: [png],
  };
  const result = await submitPayment(input);
  assert.equal(result.totalCents, 36842);
  assert.equal(x.records.get(id).transferAmountCents, 36842);
  assert.deepEqual(await submitPayment(input), result);
  assert.equal(x.calls.registers, 1);
});

test("el recibo en efectivo se registra sin procesarlo como transferencia", async () => {
  let reads = 0;
  const x = setup({
    transferText: () => {
      reads++;
      return "";
    },
  });
  const response = await x.route.POST(
    x.request({
      paymentMethod: "efectivo",
      mime: "image/png",
      bytes: new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]),
    }),
  );
  assert.equal(response.status, 200);
  assert.equal(reads, 0);
  assert.equal(x.records.get(id).paymentMethod, "efectivo");
  assert.equal(x.records.get(id).transferAmountCents, undefined);
});
