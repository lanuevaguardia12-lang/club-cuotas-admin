import { type FeeCalculatorActual, type FeeCalculatorCost } from "@/types/fee-calculator";
import { getAutoActualCostKind } from "@/lib/fee-calculator/actual-kind";
import { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";
import { type CashFlowTransactionRecord } from "@/types/dashboard";
import { formatCurrency } from "@/lib/fee-calculator/format";
import { getFinalActualAmount } from "@/lib/fee-calculator/actual-amount";
import { findActualForCost } from "@/services/database/fee-calculator/actual-lookup";
import { addMonthsToPeriod } from "@/lib/cash-flow/periods";
import { formatPeriodLabel, formatInteger } from "@/lib/cash-flow/format";

/** La cancha se paga en el mes del partido y las horas del DT a mes vencido. */
export function buildFeeCalculatorOperatingCostCashFlowTransactions({
  costs,
  actuals,
  sourcePeriods,
  targetPeriods,
}: {
  costs: FeeCalculatorCost[];
  actuals: FeeCalculatorActual[];
  sourcePeriods: string[];
  targetPeriods: Set<string>;
}): CashFlowTransactionRecord[] {
  return sourcePeriods
    .flatMap((sourcePeriod) =>
      costs
        .filter((cost) => isCostActiveForPeriod(cost, sourcePeriod))
        .flatMap((cost) => {
          const autoActualKind = getAutoActualCostKind(cost);

          if (autoActualKind !== "court" && autoActualKind !== "coach") {
            return [];
          }

          const actual = findActualForCost(cost, costs, actuals, sourcePeriod);
          if (typeof actual?.actualUnits !== "number" || actual.actualUnits <= 0)
            return [];
          const { actualUnits } = actual;
          const paymentPeriod =
            autoActualKind === "coach"
              ? addMonthsToPeriod(sourcePeriod, 1)
              : sourcePeriod;

          if (!targetPeriods.has(paymentPeriod)) {
            return [];
          }

          const amount = getFinalActualAmount(cost, actual, actualUnits);

          if (amount <= 0) {
            return [];
          }

          const concept = autoActualKind === "coach" ? "Horas DT reales" : "Cancha real";
          const unitLabel = autoActualKind === "coach" ? "horas" : "canchas";
          const paymentRule =
            autoActualKind === "coach"
              ? "Pago a mes vencido."
              : "Pago en el mes del partido.";

          return {
            id: `fee-calculator-operating-${autoActualKind}-${cost.id}-${sourcePeriod}`,
            date: `${paymentPeriod}-01`,
            period: paymentPeriod,
            type: "expense",
            concept,
            amount,
            repeatsMonthly: false,
            startPeriod: paymentPeriod,
            endPeriod: paymentPeriod,
            notes: `${paymentRule} ${formatPeriodLabel(sourcePeriod)}: ${formatInteger(actualUnits)} ${unitLabel}. Monto real: ${formatCurrency(amount)}.`,
            active: true,
            source: "fee-calculator",
            scenario: "real",
          } satisfies CashFlowTransactionRecord;
        }),
    )
    .sort((left, right) => {
      const dateComparison = (left.date ?? "").localeCompare(right.date ?? "");

      return dateComparison || left.concept.localeCompare(right.concept, "es");
    });
}
