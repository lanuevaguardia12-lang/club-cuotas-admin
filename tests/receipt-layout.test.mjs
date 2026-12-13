import assert from "node:assert/strict";
import test from "node:test";
import { receiptLayoutText } from "../services/payment-verification/receipt-layout-text.mjs";
import { createRuntime } from "./runtime.mjs";
const { parseTransferAmount } = createRuntime().load(
  "services/payment-verification/parse-transfer-amount.ts",
);
function readAmount(heights) {
  const symbols = [..."$36842"].map((text, i) => ({
    text,
    bbox: { y0: 0, y1: heights[i] },
  }));
  const text = receiptLayoutText([
    { paragraphs: [{ lines: [{ text: "$ 36842", words: [{ symbols }] }] }] },
  ]);
  return parseTransferAmount("Comprobante de transferencia\n" + text);
}
test("los centavos elevados de Mercado Pago se distinguen de los pesos enteros", () => {
  assert.equal(readAmount([79, 64, 65, 64, 35, 36]), 36842);
  assert.equal(readAmount([79, 64, 65, 64, 65, 64]), 3684200);
  assert.throws(() => readAmount([79, 64, 65, 64, 65, 35]), /Ambiguous/);
});
