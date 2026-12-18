"use server";

import { parseLocalizedNumberInput } from "@/lib/fee-calculator/parse-localized-number-input";
import { logServerError } from "@/lib/log-server-error";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { CashFlowInputError } from "@/lib/cash-flow-errors";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";

const inputSchema = z.object({
  amount: z.preprocess(
    parseLocalizedNumberInput,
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
    revalidatePlayerExpenseViews();
    return {
      ok: true,
      message: `Gasto «${expense.concept}» registrado en Cash Flow. Se descontará de la próxima cuota de ${expense.playerName}.`,
    };
  } catch (error) {
    if (!(error instanceof CashFlowInputError))
      logServerError("cash-flow.player_expense_failed", error);
    return {
      ok: false,
      message:
        error instanceof CashFlowInputError
          ? error.message
          : "No se pudo guardar el gasto. Revisá la conexión e intentá nuevamente.",
    };
  }
}

export async function updatePlayerQuotaExpenseAction(id: string, input: unknown) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, message: "Solo un administrador puede editar este gasto." };
  }
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Revisá los datos del gasto.",
    };
  }

  try {
    const expense = await getDataService().updatePlayerQuotaExpense(
      id,
      { ...parsed.data, rivalId: parsed.data.rivalId || undefined },
      { id: user.id, name: user.name },
    );
    revalidatePlayerExpenseViews();
    return {
      ok: true,
      message: `Gasto «${expense.concept}» actualizado en Cash Flow. Se descontará de la próxima cuota de ${expense.playerName}.`,
    };
  } catch (error) {
    if (!(error instanceof CashFlowInputError))
      logServerError("cash-flow.player_expense_failed", error);
    return {
      ok: false,
      message:
        error instanceof CashFlowInputError
          ? error.message
          : "No se pudo actualizar el gasto. Revisá la conexión e intentá nuevamente.",
    };
  }
}

export async function deletePlayerQuotaExpenseAction(id: string) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return { ok: false, message: "Solo un administrador puede eliminar este gasto." };
  }
  if (!id?.trim()) return { ok: false, message: "No se encontró el gasto." };

  try {
    await getDataService().deletePlayerQuotaExpense(id);
    revalidatePlayerExpenseViews();
    return { ok: true, message: "Gasto eliminado correctamente." };
  } catch (error) {
    logServerError("cash-flow.player_expense_failed", error);
    return {
      ok: false,
      message: "No se pudo eliminar el gasto. Revisá la conexión e intentá nuevamente.",
    };
  }
}

/** Una falla de refresco posterior al guardado no debe inducir al usuario a cargar dos veces el gasto. */
function revalidatePlayerExpenseViews() {
  try {
    revalidatePath("/gastos");
    revalidatePath("/cash-flow");
    revalidatePath("/mi-cuota");
    revalidatePath("/fee-calculator");
    revalidatePath("/seguimiento-cuotas");
  } catch (error) {
    logServerError("cash-flow.refresh_failed", error);
  }
}
