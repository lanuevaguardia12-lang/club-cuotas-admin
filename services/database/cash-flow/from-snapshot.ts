import type { FinanceCalculationInputs } from "@/services/database/records/fees/types";
import { DEFAULT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";
import { prepareFeePeriods } from "@/services/database/fee-calculator/build-periods";
import { mergeInferredFeeCalculatorActuals } from "@/services/database/fee-calculator/infer-actuals";
import { getPreviousPeriod } from "@/lib/fee-calculator/periods";
import { getCashFlowLedgerPeriods } from "@/lib/cash-flow/periods";
import { buildCashFlowData } from "@/services/database/cash-flow/build-data";
import { calculateExpectedFeeIncomeForCashFlow } from "@/services/database/cash-flow/fee-income";
import { buildFeeCalculatorOperatingCostCashFlowTransactions } from "@/services/database/cash-flow/operating-expenses";

/** Usa las mismas filas para los ingresos previstos y los gastos operativos de ambos escenarios. */
export function buildCashFlowFromSnapshot(
  period: string,
  inputs: FinanceCalculationInputs,
  cachedAt: string,
) {
  const { transactions } = inputs;
  if (!transactions) throw new Error("CASHFLOW_TRANSACTIONS_MISSING");
  const periods = getCashFlowLedgerPeriods(period);
  const { calculate, costs, actuals, matches } = prepareFeePeriods(inputs, cachedAt);
  const feeIncomeByPeriod = new Map(
    periods.map((month) => {
      const data = calculate(month);
      if (data.source.status === "error") throw new Error("CASHFLOW_CALCULATION_FAILED");
      return [month, calculateExpectedFeeIncomeForCashFlow(data)] as const;
    }),
  );
  const targetPeriods = new Set(periods);
  const sourcePeriods = Array.from(
    new Set([...periods, ...periods.map(getPreviousPeriod)]),
  ).sort();
  const effectiveActuals = sourcePeriods.reduce(
    (mergedActuals, sourcePeriod) =>
      mergeInferredFeeCalculatorActuals(costs, mergedActuals, matches, sourcePeriod),
    actuals,
  );

  const operatingCostTransactions = buildFeeCalculatorOperatingCostCashFlowTransactions({
    costs,
    actuals: effectiveActuals,
    sourcePeriods,
    targetPeriods,
  });
  const realManualTransactions = transactions.filter(
    (transaction) => transaction.scenario === "real",
  );
  const draftManualTransactions = transactions.filter(
    (transaction) => transaction.scenario === "draft",
  );
  const realCashFlowTransactions = [
    ...realManualTransactions,
    ...operatingCostTransactions,
  ];
  const draftCashFlowTransactions = [
    ...draftManualTransactions,
    ...operatingCostTransactions,
  ];
  const expectedFeeIncome = feeIncomeByPeriod.get(period) ?? 0;

  const empty =
    realCashFlowTransactions.length === 0 &&
    draftCashFlowTransactions.length === 0 &&
    expectedFeeIncome === 0;
  return buildCashFlowData({
    period,
    transactions: realCashFlowTransactions,
    draftTransactions: draftCashFlowTransactions,
    feeIncomeByPeriod,
    status: empty ? "empty" : "ready",
    message: empty
      ? "PostgreSQL conectado, sin movimientos ni cuotas calculadas."
      : "Cash Flow obtenido desde Supabase y el calculador de cuota.",
    cachedAt,
    revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
  });
}
