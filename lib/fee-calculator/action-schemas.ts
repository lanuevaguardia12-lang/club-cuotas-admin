import { z } from "zod";
import { parseLocalizedNumberInput } from "@/lib/fee-calculator/parse-localized-number-input";
export const benefitIdSchema = z.string().trim().min(1);
const periodSchema = z.string().regex(/^\d{4}-\d{2}$/);
const numericSchema = z.preprocess(parseLocalizedNumberInput, z.number());

export const benefitSchema = z.object({
  costId: z.string().trim().min(1).optional(),
  playerIds: z.array(z.string().trim().min(1)).min(1).optional(),
  fundraisingId: z.string().trim().min(1),
  period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  percent: numericSchema.pipe(z.number().positive().max(100)),
});

export const costSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2).max(120),
  type: z.enum(["fixed", "court", "coach", "custom"]),
  period: periodSchema,
  amount: numericSchema.pipe(z.number().min(0)),
  splitBetween: numericSchema.pipe(z.number().int().min(1)),
  assignedPlayerIds: z.array(z.string().trim().min(1)).optional(),
  forecastUnits: numericSchema.pipe(z.number().min(0)),
  notes: z.string().trim().max(500).optional(),
});

export const actualSchema = z.object({
  costId: z.string().trim().min(1),
  period: periodSchema,
  actualUnits: numericSchema.pipe(z.number().min(0)),
  actualAmount: numericSchema.pipe(z.number().min(0)).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const refundPolicySchema = z.object({
  period: periodSchema.optional(),
  rules: z
    .array(
      z
        .object({
          fromPercent: z.coerce.number().min(0).max(100),
          toPercent: z.coerce.number().min(0).max(100),
          refundPercent: z.coerce.number().min(0).max(100),
        })
        .refine((rule) => rule.toPercent >= rule.fromPercent, {
          message: "El porcentaje final no puede ser menor al inicial.",
          path: ["toPercent"],
        }),
    )
    .min(1),
});

export const calculatorPlayerStatusSchema = z.object({
  playerId: z.string().trim().min(1),
  playerName: z.string().trim().min(2).max(120),
  period: periodSchema,
  status: z.enum(["active", "inactive"]),
  notes: z.string().trim().max(500).optional(),
});
