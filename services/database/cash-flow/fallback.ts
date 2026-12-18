import {
  type CashFlowData,
  type CashFlowScenario,
  type CashFlowScenarioData,
} from "@/types/dashboard";
import { buildCashFlowMetrics } from "@/services/database/cash-flow/metrics";
import { buildCashFlowMonthlyChart } from "@/services/database/cash-flow/monthly-chart";
import { getYearPeriods } from "@/lib/cash-flow/periods";

/** Conserva la estructura de ambas vistas cuando la lectura de caja falla. */
export function buildFallbackCashFlowData({
  period,
  status,
  message,
  cachedAt,
  revalidateSeconds,
}: {
  period: string;
  status: CashFlowData["source"]["status"];
  message: string;
  cachedAt: string;
  revalidateSeconds: number;
}): CashFlowData {
  const realScenario = buildFallbackCashFlowScenarioData(period, "real");
  const draftScenario = buildFallbackCashFlowScenarioData(period, "draft");

  return {
    ...realScenario,
    period,
    draft: draftScenario,
    source: {
      provider: "postgresql",
      status,
      message,
      cachedAt,
      revalidateSeconds,
    },
  };
}

function buildFallbackCashFlowScenarioData(
  period: string,
  scenario: CashFlowScenario,
): CashFlowScenarioData {
  return {
    scenario,
    metrics: buildCashFlowMetrics({
      currentIncome: 0,
      currentExpenses: 0,
      currentBalance: 0,
      currentCashBalance: 0,
      currentPeriod: period,
      expectedFeeIncome: 0,
      additionalIncome: 0,
    }),
    charts: {
      monthly: buildCashFlowMonthlyChart(new Map(), period, []),
      annual: buildCashFlowMonthlyChart(new Map(), period, [], getYearPeriods(period)),
      monthlySeries: [],
      conceptBreakdown: [],
      matrixRows: [],
    },
    transactions: [],
    expectedFeeIncome: 0,
    additionalIncome: 0,
    additionalExpenses: 0,
    emptyState: {
      title:
        scenario === "draft" ? "Cash Flow borrador sin datos" : "Cash Flow sin datos",
      description:
        scenario === "draft"
          ? "Crea movimientos hipoteticos para armar una proyeccion borrador."
          : "Cargá movimientos en Caja para ver informacion financiera.",
    },
  };
}
