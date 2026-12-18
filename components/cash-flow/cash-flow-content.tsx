"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";
import { useLoadingRouter } from "@/hooks/use-loading-router";
import {
  type CashFlowData,
  type CashFlowScenario,
  type CashFlowScenarioData,
} from "@/types/dashboard";
import { type PlayerDirectoryItem } from "@/types/players";
import { isPlayerPaidExpenseTransaction } from "@/lib/cash-flow/transaction-source";
import { useTransactionEditor } from "@/components/cash-flow/use-transaction-editor";
import { TransactionForm } from "@/components/cash-flow/transaction-form";
import { scenarioLabels, scenarioDescriptions } from "@/lib/cash-flow/labels";
import { CashFlowTransactionsList } from "@/components/cash-flow/transactions-list";
import { CashFlowGeneralSummary } from "@/components/cash-flow/annual-summary";
import { CashFlowMonthSummary } from "@/components/cash-flow/month-summary";

interface CashFlowContentProps {
  canWrite: boolean;
  data: CashFlowData;
  initialScenario: CashFlowScenario;
  players: Pick<PlayerDirectoryItem, "id" | "name" | "status">[];
  playersError?: string;
}

const CashFlowCharts = dynamic(
  () =>
    import("@/components/cash-flow/cash-flow-charts").then((mod) => mod.CashFlowCharts),
  {
    loading: () => <CashFlowChartsLoading />,
    ssr: false,
  },
);

export function CashFlowContent({
  canWrite,
  data,
  initialScenario,
  players,
  playersError,
}: CashFlowContentProps) {
  const loadingRouter = useLoadingRouter();
  const [activeScenario, setActiveScenario] = useState<CashFlowScenario>(initialScenario);
  const activeData: CashFlowScenarioData = activeScenario === "draft" ? data.draft : data;
  const manualTransactions = useMemo(
    () =>
      activeData.transactions
        .filter(
          (transaction) =>
            transaction.source === "manual" &&
            transaction.scenario === activeScenario &&
            !isPlayerPaidExpenseTransaction(transaction),
        )
        .sort((left, right) => right.period.localeCompare(left.period)),
    [activeData.transactions, activeScenario],
  );
  const playerPaidExpenses = useMemo(
    () =>
      activeData.transactions.filter(
        (transaction) =>
          isPlayerPaidExpenseTransaction(transaction) &&
          transaction.scenario === activeScenario &&
          transaction.period === data.period,
      ),
    [activeData.transactions, activeScenario, data.period],
  );
  const selectedMonth =
    activeData.charts.annual.find((point) => point.period === data.period) ??
    activeData.charts.monthly.find((point) => point.period === data.period);
  const nextCriticalMonth = activeData.charts.annual.find(
    (point) => point.cashBalance < 0,
  );

  useEffect(() => {
    setActiveScenario(initialScenario);
  }, [initialScenario]);

  function handleScenarioChange(scenario: CashFlowScenario) {
    if (scenario === activeScenario) {
      return;
    }

    setActiveScenario(scenario);

    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("period", data.period);
      url.searchParams.set("scenario", scenario);
      window.history.replaceState(null, "", url.toString());
    }
  }

  function handlePeriodChange(period: string) {
    if (period === data.period) {
      return;
    }

    loadingRouter.push(
      `/cash-flow?period=${period}&scenario=${activeScenario}`,
      "Cargando Cash Flow...",
    );
  }

  const editor = useTransactionEditor(data.period, activeScenario);
  const { loadingMessage, deletingId, handleDelete, handleEdit, startInitialBalance } =
    editor;
  return (
    <section className="grid gap-6">
      <LoadingModal open={Boolean(loadingMessage)} description={loadingMessage} />

      <Card>
        <CardHeader className="gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <CardTitle>Periodo financiero</CardTitle>
            <p className="text-muted-foreground mt-1 text-sm">
              Las cuotas esperadas salen del calculador para el mes elegido.
            </p>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Mes</span>
            <input
              type="month"
              value={data.period}
              onChange={(event) => handlePeriodChange(event.target.value)}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </label>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader className="gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <CardTitle>Vista de Cash Flow</CardTitle>
            <p className="text-muted-foreground mt-1 text-sm">
              {scenarioDescriptions[activeScenario]}
            </p>
          </div>
          <div className="border-border bg-muted inline-grid grid-cols-2 rounded-md border p-1">
            {(["real", "draft"] as const).map((scenario) => (
              <Button
                key={scenario}
                type="button"
                variant={activeScenario === scenario ? "default" : "ghost"}
                size="sm"
                onClick={() => handleScenarioChange(scenario)}
              >
                {scenarioLabels[scenario]}
              </Button>
            ))}
          </div>
        </CardHeader>
      </Card>

      <CashFlowCharts charts={activeData.charts} selectedPeriod={data.period} />

      <CashFlowGeneralSummary
        annual={activeData.charts.annual}
        nextCriticalMonth={nextCriticalMonth}
      />

      <div className="grid gap-4 xl:grid-cols-[380px_minmax(0,1fr)]">
        <TransactionForm
          editor={editor}
          canWrite={canWrite}
          activeScenario={activeScenario}
          players={players}
          playersError={playersError}
        />
        <CashFlowTransactionsList
          canWrite={canWrite}
          deletingId={deletingId}
          onDelete={handleDelete}
          onEdit={handleEdit}
          playerPaidExpenses={playerPaidExpenses}
          scenario={activeScenario}
          transactions={manualTransactions}
        />
      </div>

      <CashFlowMonthSummary
        canWrite={canWrite}
        matrixRows={activeData.charts.matrixRows}
        onInitialBalance={startInitialBalance}
        selectedMonth={selectedMonth}
      />
    </section>
  );
}

function CashFlowChartsLoading() {
  return (
    <section className="grid gap-4">
      <Card>
        <CardHeader>
          <div className="bg-muted h-5 w-44 animate-pulse rounded" />
        </CardHeader>
        <CardContent>
          <div className="bg-muted h-[420px] w-full animate-pulse rounded-md" />
        </CardContent>
      </Card>
    </section>
  );
}
