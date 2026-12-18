import { z } from "zod";
import { type CashFlowScenario } from "@/types/dashboard";

export const transactionSchema = z
  .object({
    id: z.string().optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elegí una fecha."),
    period: z.string().regex(/^\d{4}-\d{2}$/, "Elegí un mes."),
    type: z.enum(["income", "expense"]),
    concept: z.string().trim().min(2, "Ingresá un concepto.").max(140),
    amount: z.number().positive("El monto debe ser mayor a cero."),
    repeatsMonthly: z.boolean(),
    startPeriod: z.string().regex(/^\d{4}-\d{2}$/, "Elegí mes inicial."),
    endPeriod: z.string().regex(/^\d{4}-\d{2}$/, "Elegí mes final."),
    notes: z.string().trim().max(500).optional(),
    scenario: z.enum(["real", "draft"]),
    incomeKind: z.enum(["general", "fundraising"]),
    participantPlayerIds: z.array(z.string().min(1)),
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
    if (value.participantPlayerIds.length === 0) {
      context.addIssue({
        code: "custom",
        message: "Seleccioná los jugadores que participaron.",
        path: ["participantPlayerIds"],
      });
    }
  });

export type TransactionFormValues = z.infer<typeof transactionSchema>;

export function getDefaultValues(
  period: string,
  scenario: CashFlowScenario,
): TransactionFormValues {
  return {
    amount: 0,
    concept: "",
    date: `${period}-01`,
    endPeriod: period,
    period,
    repeatsMonthly: false,
    startPeriod: period,
    type: "expense",
    notes: "",
    scenario,
    incomeKind: "general",
    participantPlayerIds: [],
  };
}
