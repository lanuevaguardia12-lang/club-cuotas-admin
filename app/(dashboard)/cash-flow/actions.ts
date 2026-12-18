"use server";

import { logServerError } from "@/lib/log-server-error";
import { revalidatePath } from "next/cache";
import { transactionSchema } from "@/lib/cash-flow/transaction-schema";

import { userToAuditActor } from "@/lib/audit";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import {
  CashFlowInputError,
  CASH_FLOW_SAVE_UNCONFIRMED,
  CASH_FLOW_DELETE_UNCONFIRMED,
  type CashFlowMutationResult,
} from "@/lib/cash-flow-errors";

function mutationFailure(
  operation: "save" | "delete",
  error: unknown,
): CashFlowMutationResult {
  if (error instanceof CashFlowInputError) return { ok: false, message: error.message };
  const reference = logServerError(`cash-flow.${operation}_failed`, error);
  return {
    ok: false,
    message: `${operation === "save" ? CASH_FLOW_SAVE_UNCONFIRMED : CASH_FLOW_DELETE_UNCONFIRMED} Referencia: ${reference}.`,
  };
}

function refreshCashFlow(): CashFlowMutationResult {
  try {
    revalidatePath("/cash-flow");
    revalidatePath("/fee-calculator");
    revalidatePath("/players/[playerId]", "page");
    revalidatePath("/mi-cuota");
    return { ok: true };
  } catch (error) {
    logServerError("cash-flow.refresh_failed", error);
    // The mutation is already committed. A refresh failure must not invite
    // the user to repeat a financial operation that has succeeded.
    return {
      ok: true,
      warning:
        "El cambio se guardó, pero no pudimos actualizar la vista. Recargá la página para verlo.",
    };
  }
}

export async function saveCashFlowTransaction(
  input: unknown,
): Promise<CashFlowMutationResult> {
  let user;
  let dataService;
  let parsed;
  try {
    user = await getCurrentUser();
    if (!user)
      return {
        ok: false,
        message: "Tu sesión venció. Iniciá sesión nuevamente para guardar el movimiento.",
      };
    if (!hasPermission(user, "cash-flow:write"))
      return { ok: false, message: "No tenés permisos para guardar movimientos." };
    const validation = transactionSchema.safeParse(input);
    if (!validation.success)
      return {
        ok: false,
        message:
          validation.error.issues[0]?.message ?? "Revisá los datos del movimiento.",
      };
    parsed = validation.data;
    dataService = getDataService();
    await dataService.upsertCashFlowTransaction(parsed);
  } catch (error) {
    return mutationFailure("save", error);
  }
  try {
    await dataService.recordAuditEvent({
      actor: userToAuditActor(user),
      action: "api.request",
      entityType: "cash-flow",
      entityId: parsed.id || parsed.concept,
      summary: parsed.id
        ? "Movimiento de cash flow actualizado."
        : "Movimiento de cash flow creado.",
      metadata: {
        concept: parsed.concept,
        type: parsed.type,
        amount: parsed.amount,
        period: parsed.period,
        scenario: parsed.scenario,
        repeatsMonthly: parsed.repeatsMonthly,
        incomeKind: parsed.incomeKind,
        participantPlayerIds: parsed.participantPlayerIds.join(","),
      },
    });
  } catch (error) {
    logServerError("cash-flow.audit_failed", error);
  }
  return refreshCashFlow();
}

export async function deleteCashFlowTransaction(
  transactionId: string,
): Promise<CashFlowMutationResult> {
  let user;
  let dataService;
  try {
    user = await getCurrentUser();
    if (!user)
      return {
        ok: false,
        message:
          "Tu sesión venció. Iniciá sesión nuevamente para eliminar el movimiento.",
      };
    if (!hasPermission(user, "cash-flow:write"))
      return { ok: false, message: "No tenés permisos para eliminar movimientos." };
    if (typeof transactionId !== "string" || !transactionId.trim())
      return { ok: false, message: "Seleccioná un movimiento válido." };
    dataService = getDataService();
    await dataService.deleteCashFlowTransaction(transactionId);
  } catch (error) {
    return mutationFailure("delete", error);
  }
  try {
    await dataService.recordAuditEvent({
      actor: userToAuditActor(user),
      action: "api.request",
      entityType: "cash-flow",
      entityId: transactionId,
      summary: "Movimiento de cash flow desactivado.",
      metadata: { transactionId },
    });
  } catch (error) {
    logServerError("cash-flow.audit_failed", error);
  }
  return refreshCashFlow();
}
