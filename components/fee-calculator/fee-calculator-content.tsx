"use client";

import { CalendarDays, CircleDollarSign, ListChecks, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";
import { useLoadingRouter } from "@/hooks/use-loading-router";
import { type FeeCalculatorData } from "@/types/fee-calculator";
import { FeeCalculatorNotice } from "@/components/fee-calculator/fee-calculator-notice";
import { RefundPolicyEditor } from "@/components/fee-calculator/refund-policy-editor";
import { CostList } from "@/components/fee-calculator/cost-list";
import { AdjustmentList } from "@/components/fee-calculator/adjustment-list";
import { CalculatorPlayersPanel } from "@/components/fee-calculator/calculator-players-panel";
import { RepeatStructurePanel } from "@/components/fee-calculator/repeat-structure-panel";
import { ActualUnitsPanel } from "@/components/fee-calculator/actual-units-panel";
import { AttendanceBreakdown } from "@/components/fee-calculator/attendance-breakdown";
import { PlayerCalculationsTable } from "@/components/fee-calculator/player-calculations-table";
import { MetricCard } from "@/components/fee-calculator/metric-card";
import {
  isCostActiveInPeriod,
  getTrackedActualCosts,
} from "@/lib/fee-calculator/cost-selection";
import { formatCurrency, formatNumber, formatPeriod } from "@/lib/fee-calculator/format";
import { useCostEditor } from "@/components/fee-calculator/use-cost-editor";
import { useRepeatCosts } from "@/components/fee-calculator/use-repeat-costs";
import { CostEditor } from "@/components/fee-calculator/cost-editor";
import { FundraisingBenefitPanel } from "@/components/fee-calculator/fundraising-benefit-panel";

interface FeeCalculatorContentProps {
  canMaintain: boolean;
  data: FeeCalculatorData;
}

export function FeeCalculatorContent({ canMaintain, data }: FeeCalculatorContentProps) {
  const loadingRouter = useLoadingRouter();
  const [loadingMessage, setLoadingMessage] = useState("");
  const currentPeriodCosts = useMemo(
    () => data.costs.filter((cost) => isCostActiveInPeriod(cost, data.period)),
    [data.costs, data.period],
  );
  const trackedActualCosts = useMemo(
    () => getTrackedActualCosts(data.costs, data.previousPeriod),
    [data.costs, data.previousPeriod],
  );
  const sortedCalculations = useMemo(
    () =>
      [...data.playerCalculations].sort((left, right) =>
        left.playerName.localeCompare(right.playerName, "es"),
      ),
    [data.playerCalculations],
  );

  function handlePeriodChange(period: string) {
    if (period === data.period) {
      return;
    }

    loadingRouter.push(
      `/fee-calculator?period=${period}`,
      "Cargando calculador de cuota...",
    );
  }

  const editor = useCostEditor(data, setLoadingMessage);
  const {
    editingCostName,
    editingCostId,
    isDirty,
    isSubmitting,
    handleEditCost,
    cancelEdit,
  } = editor;
  const costEditor = <CostEditor editor={editor} />;
  const {
    repeatablePeriods,
    repeatMonths,
    repeatMessage,
    isRepeating,
    toggleRepeatMonth,
    handleRepeatStructure,
  } = useRepeatCosts(data, currentPeriodCosts, setLoadingMessage);
  return (
    <section className="grid gap-6">
      <LoadingModal open={Boolean(loadingMessage)} description={loadingMessage} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={CircleDollarSign}
          label="Cuota base"
          value={formatCurrency(data.summary.plannedCurrentQuota)}
          detail={`Costos de base de ${formatPeriod(data.period)}`}
        />
        <MetricCard
          icon={RotateCcw}
          label="Ajuste reales"
          value={formatCurrency(data.summary.previousCostVariance)}
          detail={`${data.adjustments.length} conceptos de ${formatPeriod(data.previousPeriod)}`}
        />
        <MetricCard
          icon={CalendarDays}
          label="Cuota con ajustes"
          value={formatCurrency(data.summary.baseQuota)}
          detail={`Base +/- reales de ${formatPeriod(data.previousPeriod)}`}
        />
        <MetricCard
          icon={ListChecks}
          label="Partidos"
          value={String(data.summary.totalMatchesPreviousPeriod)}
          detail={`${data.summary.totalLocalMatchesPreviousPeriod} locales · ${formatNumber(data.summary.coachHoursPreviousPeriod)} h DT`}
        />
      </div>

      <Card>
        <CardHeader className="gap-4 md:flex-row md:items-start md:justify-between">
          <div>
            <CardTitle>Período de cuota</CardTitle>
            <p className="text-muted-foreground mt-1 text-sm">
              La cuota de este mes usa asistencia, gastos y reales del mes anterior.
            </p>
          </div>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Cuota a calcular</span>
            <input
              type="month"
              value={data.period}
              onChange={(event) => handlePeriodChange(event.target.value)}
              className="border-input bg-background focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </label>
        </CardHeader>
      </Card>

      <FeeCalculatorNotice data={data} rows={sortedCalculations} />

      <Card id="costs-and-benefits">
        <CardHeader>
          <CardTitle>Costos y beneficios</CardTitle>
          <p className="text-muted-foreground text-sm">
            Cargá el costo y administrá sus descuentos en la misma tarjeta. Al editarlo,
            se conservan los beneficios hasta el nuevo importe; cualquier diferencia
            vuelve al saldo del jugador.
          </p>
        </CardHeader>
        <CardContent className="grid gap-6">
          {!editingCostName ? costEditor : null}
          <CostList
            canMaintain={canMaintain}
            costs={currentPeriodCosts}
            onEditCost={handleEditCost}
            onCostRemoved={cancelEdit}
            period={data.period}
            players={data.players}
            data={data}
            editingCostId={editingCostName ? editingCostId : undefined}
            editor={costEditor}
            hasUnsavedChanges={isDirty || isSubmitting}
          />
          <details className="border-border rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">
              Beneficios sobre la cuota general
            </summary>
            <FundraisingBenefitPanel key={data.period} data={data} embedded />
          </details>
        </CardContent>
      </Card>
      <RefundPolicyEditor period={data.period} rules={data.refundPolicy} />

      <AdjustmentList data={data} />

      <CalculatorPlayersPanel data={data} />

      <RepeatStructurePanel
        costsCount={currentPeriodCosts.length}
        data={data}
        isRepeating={isRepeating}
        message={repeatMessage}
        onRepeat={handleRepeatStructure}
        onToggleMonth={toggleRepeatMonth}
        periods={repeatablePeriods}
        selectedPeriods={repeatMonths}
      />

      <ActualUnitsPanel data={data} costs={trackedActualCosts} />

      <AttendanceBreakdown data={data} rows={sortedCalculations} />

      <PlayerCalculationsTable rows={sortedCalculations} />
    </section>
  );
}
