import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  deleteFeeCalculatorCost,
  resetFeeCalculatorCosts,
} from "@/app/(dashboard)/fee-calculator/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";
import { type FeeCalculatorCost, type FeeCalculatorData } from "@/types/fee-calculator";
import { Info } from "@/components/fee-calculator/amount-with-help";
import {
  getUnitLabel,
  getCostTypeLabel,
  getCostAssignmentLabel,
} from "@/lib/fee-calculator/cost-labels";
import {
  formatPreciseCurrency,
  formatNumber,
  formatPeriod,
} from "@/lib/fee-calculator/format";
import { FundraisingBenefitPanel } from "@/components/fee-calculator/fundraising-benefit-panel";

const RESET_COSTS_CONFIRMATION_TEXT = "LIMPIAR";

export function CostList({
  data,
  editingCostId,
  editor,
  hasUnsavedChanges,
  canMaintain,
  costs,
  onEditCost,
  onCostRemoved,
  period,
  players,
}: {
  data: FeeCalculatorData;
  editingCostId?: string;
  editor: ReactNode;
  hasUnsavedChanges: boolean;
  canMaintain: boolean;
  costs: FeeCalculatorCost[];
  onEditCost: (cost: FeeCalculatorCost) => void;
  onCostRemoved: () => void;
  period: string;
  players: FeeCalculatorData["players"];
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [loadingMessage, setLoadingMessage] = useState("");
  const [resettingCosts, setResettingCosts] = useState(false);

  if (costs.length === 0) {
    return (
      <section className="grid gap-3">
        <LoadingModal open={Boolean(loadingMessage)} description={loadingMessage} />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Costos cargados</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Costos de {formatPeriod(period)}. Cada mes mantiene su estructura
              independiente.
            </p>
          </div>
          {canMaintain ? (
            <Button
              type="button"
              variant="destructive"
              disabled={resettingCosts}
              onClick={handleResetCosts}
            >
              <Trash2 />
              Limpiar costos
            </Button>
          ) : null}
        </div>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : null}
        <Card>
          <CardContent className="text-muted-foreground p-5 text-sm">
            Todavía no hay costos cargados para {formatPeriod(period)}.
          </CardContent>
        </Card>
      </section>
    );
  }

  async function handleDelete(costId: string) {
    setError("");
    setDeletingId(costId);
    setLoadingMessage("Eliminando costo...");

    try {
      await deleteFeeCalculatorCost(costId);
      if (editingCostId === costId) onCostRemoved();
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo completar la operación.",
      );
    } finally {
      setDeletingId("");
      setLoadingMessage("");
    }
  }

  async function handleResetCosts() {
    const confirmation = window.prompt(
      `Esto borra todos los costos y cantidades reales del calculador. Escribí ${RESET_COSTS_CONFIRMATION_TEXT} para confirmar.`,
    );

    if (confirmation?.trim().toUpperCase() !== RESET_COSTS_CONFIRMATION_TEXT) {
      return;
    }

    setResettingCosts(true);
    setError("");
    setLoadingMessage("Limpiando costos del calculador...");

    try {
      await resetFeeCalculatorCosts();
      onCostRemoved();
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "No se pudo completar la operación.",
      );
    } finally {
      setResettingCosts(false);
      setLoadingMessage("");
    }
  }

  return (
    <section className="grid gap-3">
      <LoadingModal open={Boolean(loadingMessage)} description={loadingMessage} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Costos cargados</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Costos de {formatPeriod(period)}. Cada mes mantiene su estructura
            independiente.
          </p>
        </div>
        {canMaintain ? (
          <Button
            type="button"
            variant="destructive"
            disabled={resettingCosts}
            onClick={handleResetCosts}
          >
            <Trash2 />
            Limpiar costos
          </Button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      <div className="grid gap-3">
        {costs.map((cost) => (
          <Card key={cost.id} id={`cost-${cost.id}`}>
            <CardContent className="grid gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{cost.name}</h3>
                    <Badge variant="secondary">{getCostTypeLabel(cost)}</Badge>
                  </div>
                  <p className="text-muted-foreground mt-1 text-sm">
                    {formatPeriod(cost.startPeriod)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Editar costo y beneficios de ${cost.name}`}
                    onClick={() => onEditCost(cost)}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Eliminar ${cost.name}`}
                    disabled={deletingId === cost.id}
                    onClick={() => handleDelete(cost.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-6">
                <Info label="Monto unitario" value={formatPreciseCurrency(cost.amount)} />
                <Info label="Divide" value={String(cost.splitBetween)} />
                <Info label="Aplica a" value={getCostAssignmentLabel(cost, players)} />
                <Info
                  label={getUnitLabel(cost)}
                  value={formatNumber(cost.forecastUnits)}
                />
                <Info
                  label="Total"
                  value={formatPreciseCurrency(cost.amount * cost.forecastUnits)}
                />
                <Info
                  label="Cuota/persona"
                  value={formatPreciseCurrency(
                    (cost.amount * cost.forecastUnits) / Math.max(cost.splitBetween, 1),
                  )}
                />
              </div>
              {editingCostId === cost.id ? editor : null}
              {cost.type === "custom" ||
              data.benefitApplications?.some(
                (application) => application.costId === cost.id,
              ) ? (
                <FundraisingBenefitPanel
                  key={`${cost.id}:${data.period}`}
                  data={data}
                  cost={cost}
                  embedded
                  blocked={editingCostId === cost.id && hasUnsavedChanges}
                />
              ) : null}
              {cost.notes ? (
                <p className="text-muted-foreground text-sm">{cost.notes}</p>
              ) : null}
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
}
