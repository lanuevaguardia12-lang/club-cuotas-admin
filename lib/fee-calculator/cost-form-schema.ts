import { z } from "zod";

export const costSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().trim().min(2, "Ingresá un nombre.").max(120),
    type: z.enum(["fixed", "court", "coach", "custom"]),
    period: z.string().regex(/^\d{4}-\d{2}$/, "Elegí el mes del costo."),
    amount: z.number().min(0, "El monto no puede ser negativo."),
    splitBetween: z.number().int().min(1, "Debe dividirse por al menos 1."),
    assignedPlayerIds: z.array(z.string()).default([]),
    assignmentMode: z.enum(["all_active", "custom"]).default("all_active"),
    forecastUnits: z.number().min(0, "La cantidad no puede ser negativa."),
    notes: z.string().trim().max(500).optional(),
  })
  .refine(
    (values) =>
      values.assignmentMode === "all_active" || values.assignedPlayerIds.length > 0,
    {
      message: "Elegí al menos un jugador o usá todos los activos.",
      path: ["assignedPlayerIds"],
    },
  );

export type CostFormValues = z.input<typeof costSchema>;
export type CostSubmitValues = z.output<typeof costSchema>;
