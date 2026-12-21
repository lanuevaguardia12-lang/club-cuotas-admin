import { z } from "zod";
import {
  RECEIPT_BUCKET,
  MAX_RECEIPT_BYTES,
  RECEIPT_MIME_TYPES,
} from "@/lib/player-payment/constants";

export const playerPaymentSchema = z.object({
  id: z.uuid(),
  paymentMethod: z.enum(["transferencia", "efectivo"]).default("transferencia"),
  expectedQuotas: z
    .array(
      z.object({
        period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
        amountCents: z.number().int().positive().safe(),
      }),
    )
    .min(1, "Seleccioná al menos una cuota.")
    .max(240)
    .refine(
      (items) => new Set(items.map((i) => i.period)).size === items.length,
      "No repitas cuotas.",
    ),
});
const receiptFileSchema = z.object({
  objectPath: z.string().regex(/^[a-f0-9]{32}\/[a-f0-9-]{36}\.(pdf|jpg|png|webp)$/),
  fileName: z.string().min(1).max(150),
  mimeType: z.enum(RECEIPT_MIME_TYPES),
  fileSize: z.number().int().positive().max(MAX_RECEIPT_BYTES),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
export const paymentReceiptSchema = receiptFileSchema.extend({
  paymentMethod: z.enum(["transferencia", "efectivo"]).optional(),
  transferAmountCents: z.number().int().safe().positive().optional(),
  bucket: z.literal(RECEIPT_BUCKET),
  secondReceipt: receiptFileSchema.optional(),
});

export type PaymentPayload = z.infer<typeof playerPaymentSchema>;
