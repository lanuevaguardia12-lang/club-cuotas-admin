import { prepareReceipts } from "@/services/payment-verification/prepare-receipts";
import { validateTransfer } from "@/services/payment-verification/validate-transfer";
import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { limitedPaymentForm } from "@/lib/payment-upload";
import {
  assertReceiptReplay,
  playerPaymentSchema,
  RECEIPT_BUCKET,
  selectPaymentQuotas,
} from "@/lib/player-payment";
import { getDataService } from "@/services/data-service";
import { PaymentReceiptsStore } from "@/services/database/payment-receipts-store";
import { cleanUncommittedFiles } from "@/services/storage/clean-uncommitted-receipts";
import { uploadPaymentReceipt } from "@/services/storage/payment-receipts";
import type { PaymentReceiptRecord, ReceiptFile } from "@/types/player-payment";
export const runtime = "nodejs";
export const maxDuration = 120;
function success(record: PaymentReceiptRecord) {
  return Response.json(
    {
      id: record.id,
      totalCents: record.totalCents,
      periods: record.quotas.map((q) => q.period),
      hasSecondReceipt: Boolean(record.secondReceipt),
      receiptUrl: `/api/payment-receipts/${record.id}`,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "player")
    return Response.json({ error: "No autorizado." }, { status: 403 });
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "Origen inválido." }, { status: 403 });
  const attemptedPaths: string[] = [];
  let id: string | undefined,
    sha256: string | undefined,
    secondSha256: string | undefined;
  let expectedQuotas: PaymentReceiptRecord["quotas"] = [];
  try {
    const form = await limitedPaymentForm(request);
    const payload = playerPaymentSchema.safeParse(
      JSON.parse(String(form.get("payload") ?? "null")),
    );
    if (!payload.success)
      return Response.json(
        { error: payload.error.issues[0]?.message ?? "Seleccioná las cuotas." },
        { status: 400 },
      );
    id = payload.data.id;
    expectedQuotas = payload.data.expectedQuotas;
    const { paymentMethod } = payload.data;
    const files = await prepareReceipts(form, paymentMethod);
    sha256 = files[0].sha256;
    secondSha256 = files[1]?.sha256;
    const receipts = new PaymentReceiptsStore();
    const existing = await receipts.find(id);
    if (existing) {
      assertReceiptReplay(existing, user.id, { expectedQuotas, sha256, secondSha256 });
      return success(existing);
    }
    const dataService = getDataService();
    const debt = await dataService.getPlayerPaymentData(user);
    const { total } = selectPaymentQuotas(debt, expectedQuotas);
    const transferAmountCents =
      paymentMethod === "transferencia"
        ? await validateTransfer(files, total)
        : undefined;
    const folder = createHash("sha256").update(debt.playerId).digest("hex").slice(0, 32);
    const uploaded: ReceiptFile[] = [];
    for (const file of files) {
      const { bytes, extension, ...metadata } = file;
      const objectPath = `${folder}/${randomUUID()}.${extension}`;
      attemptedPaths.push(objectPath);
      await uploadPaymentReceipt(objectPath, bytes, metadata.mimeType);
      uploaded.push({ ...metadata, objectPath });
    }
    const record = await dataService.registerPlayerPayment(user, {
      id,
      expectedQuotas,
      receipt: {
        paymentMethod,
        transferAmountCents,
        bucket: RECEIPT_BUCKET,
        ...uploaded[0],
        secondReceipt: uploaded[1],
      },
    });
    await cleanUncommittedFiles(attemptedPaths, record);
    for (const page of [
      "/",
      "/mi-cuota",
      "/pagar-cuota",
      "/players",
      "/payments",
      "/cash-flow",
    ])
      revalidatePath(page);
    return success(record);
  } catch (error) {
    if (attemptedPaths.length && id && sha256) {
      try {
        const committed = await new PaymentReceiptsStore().find(id);
        await cleanUncommittedFiles(attemptedPaths, committed);
        if (committed) {
          assertReceiptReplay(committed, user.id, {
            expectedQuotas,
            sha256,
            secondSha256,
          });
          return success(committed);
        }
      } catch {
        /* Preserve files if the database cannot confirm which ones were committed. */
      }
    }
    const safe =
      error instanceof Error &&
      [
        "Cargá un",
        "El recibo de efectivo",
        "Los comprobantes deben",
        "La suma de los dos",
        "El importe no coincide",
        "No pudimos leer el importe",
        "El análisis tardó demasiado",
        "Este comprobante ya",
        "Las cuotas cambiaron",
        "El comprobante debe",
        "Esta solicitud de pago",
        "La carga de comprobantes",
        "No se pudo guardar el comprobante",
      ].some((prefix) => error.message.startsWith(prefix));
    return Response.json(
      {
        error: safe
          ? (error as Error).message
          : "No se pudo registrar el pago. Actualizá la pantalla e intentá nuevamente.",
      },
      { status: 400 },
    );
  }
}
