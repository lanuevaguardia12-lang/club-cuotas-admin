"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { CashFlowInputError } from "@/lib/cash-flow-errors";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";

const inputSchema = z.object({
  amount: z.preprocess(
    parseAmount,
    z.number().positive("El monto debe ser mayor a cero."),
  ),
  concept: z.string().trim().min(2, "Ingresá un concepto.").max(140),
  date: z.iso.date("Elegí una fecha válida."),
  playerId: z.string().trim().min(1, "Elegí quién pagó."),
  rivalId: z.string().trim().optional(),
});

export async function createPlayerQuotaExpenseAction(input: unknown) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, message: "Solo un administrador puede cargar este gasto." };
  }
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Revisá los datos del gasto.",
    };
  }

  try {
    const service = getDataService();
    const expense = await service.createPlayerQuotaExpense(
      {
        ...parsed.data,
        rivalId: parsed.data.rivalId || undefined,
      },
      { id: user.id, name: user.name },
    );
    revalidatePath("/cash-flow");
    revalidatePath("/mi-cuota");
    revalidatePath("/fee-calculator");
    revalidatePath("/seguimiento-cuotas");
    return { ok: true, message: "Gasto guardado; se descontará de la próxima cuota." };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof CashFlowInputError
          ? error.message
          : "No se pudo guardar el gasto. Revisá la conexión e intentá nuevamente.",
    };
  }
}

function parseAmount(value: unknown) {
  if (typeof value !== "string") return value;
  const normalized = value.trim().replace(/[^\d,.-]/g, "");
  if (!normalized) return Number.NaN;
  const comma = normalized.lastIndexOf(",");
  const dot = normalized.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    return Number(
      comma > dot
        ? normalized.replace(/\./g, "").replace(",", ".")
        : normalized.replace(/,/g, ""),
    );
  }
  if (comma >= 0) return Number(normalized.replace(",", "."));
  if (/^\d{1,3}(\.\d{3})+$/.test(normalized)) {
    return Number(normalized.replace(/\./g, ""));
  }
  return Number(normalized);
}
