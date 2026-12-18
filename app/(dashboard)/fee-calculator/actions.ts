"use server";

import { revalidateFees } from "@/lib/fee-calculator/revalidate";
import { logServerError } from "@/lib/log-server-error";
import {
  benefitIdSchema,
  costSchema,
  benefitSchema,
  actualSchema,
  refundPolicySchema,
  calculatorPlayerStatusSchema,
} from "@/lib/fee-calculator/action-schemas";

import { userToAuditActor } from "@/lib/audit";
import { assertPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";

export async function saveFeeCalculatorCost(input: unknown) {
  const user = await getCurrentUser();
  assertPermission(user, "fee-calculator:manage");

  const parsed = costSchema.parse(input);
  const dataService = getDataService();
  const monthlyCost = {
    ...parsed,
    startPeriod: parsed.period,
    endPeriod: parsed.period,
    repeatsMonthly: false,
  };

  await dataService.upsertFeeCalculatorCost(monthlyCost);
  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "fee",
        entityId: parsed.id || parsed.name,
        summary: "Costo del calculador actualizado.",
        metadata: {
          name: parsed.name,
          type: parsed.type,
          period: parsed.period,
        },
      })
      .catch((error) => logServerError("fee.audit_failed", error));
  }

  revalidateFees("finance");

  return { ok: true };
}

export async function applyFundraisingBenefit(input: unknown) {
  const user = await getCurrentUser();
  assertPermission(user, "fee-calculator:manage");
  const parsed = benefitSchema.parse(input);
  const dataService = getDataService();
  await dataService.applyFundraisingBenefit(parsed);

  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "fee",
        entityId: `${parsed.fundraisingId}:${parsed.period}`,
        summary: "Beneficio de recaudación aplicado a la cuota.",
        metadata: {
          fundraisingId: parsed.fundraisingId,
          period: parsed.period,
          percent: parsed.percent,
          costId: parsed.costId ?? null,
          playerIds: parsed.playerIds ? JSON.stringify(parsed.playerIds) : "all",
        },
      })
      .catch((error) => logServerError("fee.audit_failed", error));
  }

  revalidateFees("finance");
  return { ok: true };
}

export async function deleteFundraisingBenefit(applicationId: string) {
  const user = await getCurrentUser();
  assertPermission(user, "fee-calculator:manage");
  const id = benefitIdSchema.parse(applicationId);
  const dataService = getDataService();
  await dataService.deleteFundraisingBenefit(id);
  if (user)
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "fee",
        entityId: id,
        summary: "Beneficio eliminado y saldo reintegrado a los jugadores.",
        metadata: { applicationId: id },
      })
      .catch((error) => logServerError("fee.audit_failed", error));
  revalidateFees("finance");
  return { ok: true };
}

export async function deleteFeeCalculatorCost(costId: string) {
  const user = await getCurrentUser();
  assertPermission(user, "fee-calculator:manage");

  const dataService = getDataService();

  await dataService.deleteFeeCalculatorCost(costId);
  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "fee",
        entityId: costId,
        summary: "Costo del calculador desactivado.",
        metadata: {
          costId,
        },
      })
      .catch((error) => logServerError("fee.audit_failed", error));
  }

  revalidateFees("fees");

  return { ok: true };
}

export async function resetFeeCalculatorCosts() {
  const user = await getCurrentUser();
  assertPermission(user, "maintenance:manage");

  const dataService = getDataService();

  await dataService.resetFeeCalculatorCosts();
  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "fee",
        entityId: "fee-calculator-costs",
        summary: "Costos y cantidades reales del calculador reiniciados.",
        metadata: {
          ranges: "CalculadoraCostos, CalculadoraReales",
        },
      })
      .catch((error) => logServerError("fee.audit_failed", error));
  }

  revalidateFees("finance");

  return { ok: true };
}

export async function saveFeeCalculatorActual(input: unknown) {
  const user = await getCurrentUser();
  assertPermission(user, "fee-calculator:manage");

  const parsed = actualSchema.parse(input);
  const dataService = getDataService();

  await dataService.updateFeeCalculatorActual(parsed);
  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "fee",
        entityId: `${parsed.costId}:${parsed.period}`,
        summary: "Cantidad real del calculador actualizada.",
        metadata: {
          costId: parsed.costId,
          period: parsed.period,
          actualUnits: parsed.actualUnits,
          actualAmount: parsed.actualAmount ?? null,
        },
      })
      .catch((error) => logServerError("fee.audit_failed", error));
  }

  revalidateFees("fees");

  return { ok: true };
}

export async function saveFeeRefundPolicy(input: unknown) {
  const user = await getCurrentUser();
  assertPermission(user, "fee-calculator:manage");

  const parsed = refundPolicySchema.parse(input);
  const dataService = getDataService();

  await dataService.updateFeeRefundPolicy(parsed);
  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "fee",
        entityId: "refund-policy",
        summary: "Politica de devoluciones actualizada.",
        metadata: {
          rules: parsed.rules.length,
        },
      })
      .catch((error) => logServerError("fee.audit_failed", error));
  }

  revalidateFees("fees");

  return { ok: true };
}

export async function updateFeeCalculatorPlayerStatus(input: unknown) {
  const user = await getCurrentUser();
  assertPermission(user, "fee-calculator:manage");

  const parsed = calculatorPlayerStatusSchema.parse(input);
  const dataService = getDataService();

  await dataService.updateFeeCalculatorPlayerStatus(parsed);

  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "player",
        entityId: `${parsed.playerId}:${parsed.period}`,
        summary: "Estado mensual del jugador actualizado desde el calculador.",
        metadata: {
          name: parsed.playerName,
          period: parsed.period,
          status: parsed.status,
        },
      })
      .catch((error) => logServerError("fee.audit_failed", error));
  }

  revalidateFees("finance");

  return { ok: true };
}
