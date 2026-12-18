import { z } from "zod";
const periodSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Elegí un mes válido.");

export const transactionSchema = z
  .object({
    id: z.string().trim().optional(),
    date: z.iso.date("Elegí una fecha válida."),
    period: periodSchema,
    type: z.enum(["income", "expense"]),
    concept: z
      .string()
      .trim()
      .min(2, "Ingresá un concepto de al menos dos caracteres.")
      .max(140, "El concepto es demasiado largo."),
    amount: z.coerce.number().positive("El monto debe ser mayor a cero."),
    repeatsMonthly: z.boolean(),
    startPeriod: periodSchema,
    endPeriod: periodSchema,
    notes: z.string().trim().max(500).optional(),
    scenario: z.enum(["real", "draft"]).default("real"),
    incomeKind: z.enum(["general", "fundraising"]).default("general"),
    participantPlayerIds: z.array(z.string().trim().min(1)).default([]),
  })
  .refine((value) => value.endPeriod >= value.startPeriod, {
    message: "El mes final no puede ser anterior al inicial.",
    path: ["endPeriod"],
  })
  .superRefine((value, context) => {
    if (value.incomeKind !== "fundraising") return;
    if (value.type !== "income" || value.scenario !== "real" || value.repeatsMonthly) {
      context.addIssue({
        code: "custom",
        message: "La recaudación debe ser un ingreso real sin repetición mensual.",
        path: ["incomeKind"],
      });
    }
    if (
      value.participantPlayerIds.length === 0 ||
      new Set(value.participantPlayerIds).size !== value.participantPlayerIds.length
    ) {
      context.addIssue({
        code: "custom",
        message: "Seleccioná al menos un jugador, sin repetir participantes.",
        path: ["participantPlayerIds"],
      });
    }
  });
