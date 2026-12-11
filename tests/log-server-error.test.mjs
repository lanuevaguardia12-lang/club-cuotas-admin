import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const { logServerError } = createRuntime().load("lib/log-server-error.ts");

test("el log conserva el código y la referencia sin exponer el error original", (t) => {
  const output = t.mock.method(console, "error", () => {});
  const error = Object.assign(new Error("datos privados"), { code: "23505" });
  const reference = logServerError("whatsapp.reminders_failed", error);
  assert.match(reference, /^[a-f0-9]{8}$/);
  assert.deepEqual(output.mock.calls[0].arguments, [
    "whatsapp.reminders_failed",
    { reference, code: "23505" },
  ]);
  logServerError("league.refresh_failed", { code: "sql con datos" });
  assert.equal(output.mock.calls[1].arguments[1].code, "UNEXPECTED");
});
