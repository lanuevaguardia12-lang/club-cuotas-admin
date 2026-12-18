import { moneyCents } from "@/lib/player-payment";
import { type FeeCalculatorData } from "@/types/fee-calculator";
import { type CashFlowTransactionRecord } from "@/types/dashboard";

/** Suma importes individuales ya redondeados a centavos para coincidir con las cuotas exigibles. */
export function calculateExpectedFeeIncomeForCashFlow(data: FeeCalculatorData) {
  return (
    data.playerCalculations.reduce(
      (cents, calculation) => cents + moneyCents(calculation.finalQuota),
      0,
    ) / 100
  );
}

export function buildFeeIncomeTransactions(
  feeIncomeByPeriod: Map<string, number>,
): CashFlowTransactionRecord[] {
  return Array.from(feeIncomeByPeriod.entries())
    .filter(([, amount]) => amount > 0)
    .map(([period, amount]) => ({
      id: `fee-income-${period}`,
      date: `${period}-01`,
      period,
      type: "income",
      concept: "Cuotas calculadas",
      amount,
      repeatsMonthly: false,
      startPeriod: period,
      endPeriod: period,
      notes: "Ingreso esperado calculado desde el calculador de cuota.",
      active: true,
      source: "fee-calculator",
      scenario: "real",
    }));
}
