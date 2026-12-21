import "server-only";
import type {
  FeeRefundPolicyRule,
  UpdateFeeRefundPolicyInput,
} from "@/types/fee-calculator";
import { rowsToRecords, pick } from "@/services/database/record-fields";
import { getDefaultRefundPolicy } from "@/lib/fee-calculator/get-default-refund-policy";
import { DataServiceError } from "@/services/data-service-error";
import { parseMoney } from "@/services/database/record-money";

export const feeRefundPolicyHeaders = ["desde", "hasta", "devolucion"];

export function mapRowsToRefundPolicy(rows: unknown[][]): FeeRefundPolicyRule[] {
  const rules = rowsToRecords(rows)
    .map((record) => {
      const fromPercent = parsePercentValue(pick(record, ["desde", "from"]));
      const toPercent = parsePercentValue(pick(record, ["hasta", "to"]));
      const refundPercent = parsePercentValue(
        pick(record, ["devolucion", "devolucion_", "refund", "porcentaje"]),
      );

      if (
        !Number.isFinite(fromPercent) ||
        !Number.isFinite(toPercent) ||
        !Number.isFinite(refundPercent)
      ) {
        return null;
      }

      return {
        fromPercent,
        toPercent,
        refundPercent,
      } satisfies FeeRefundPolicyRule;
    })
    .filter((rule): rule is FeeRefundPolicyRule => Boolean(rule))
    .sort((left, right) => left.fromPercent - right.fromPercent);

  return rules.length > 0 ? rules : getDefaultRefundPolicy();
}

export function normalizeFeeRefundPolicyInput(
  input: UpdateFeeRefundPolicyInput,
): FeeRefundPolicyRule[] {
  const rules = input.rules
    .map((rule) => ({
      fromPercent: Math.max(Number(rule.fromPercent), 0),
      toPercent: Math.min(Math.max(Number(rule.toPercent), 0), 100),
      refundPercent: Math.min(Math.max(Number(rule.refundPercent), 0), 100),
    }))
    .filter(
      (rule) =>
        Number.isFinite(rule.fromPercent) &&
        Number.isFinite(rule.toPercent) &&
        Number.isFinite(rule.refundPercent) &&
        rule.toPercent >= rule.fromPercent,
    )
    .sort((left, right) => left.fromPercent - right.fromPercent);

  if (rules.length === 0) {
    throw new DataServiceError(
      "La politica de devoluciones debe tener al menos una regla valida.",
      "CONFIGURATION_ERROR",
    );
  }

  return rules;
}

function parsePercentValue(value: string) {
  if (!value) {
    return Number.NaN;
  }

  return parseMoney(value.replace("%", ""));
}
