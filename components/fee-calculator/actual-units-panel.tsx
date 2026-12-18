import { getFinalActualAmount } from "@/lib/fee-calculator/actual-amount";
import { Pencil, Save, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveFeeCalculatorActual } from "@/app/(dashboard)/fee-calculator/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingModal } from "@/components/ui/loading-modal";
import { type FeeCalculatorCost, type FeeCalculatorData } from "@/types/fee-calculator";
import { parseLocalizedNumberInput } from "@/lib/fee-calculator/parse-localized-number-input";
import { Info } from "@/components/fee-calculator/amount-with-help";
import { getForecastLabel } from "@/lib/fee-calculator/cost-labels";
import {
  formatPreciseCurrency,
  formatSignedCurrency,
  formatNumber,
  formatSignedNumber,
  formatPeriod,
} from "@/lib/fee-calculator/format";
import {
  getActualLabel,
  getInferredActualUnits,
  getActualDetail,
  getActualSourceLabel,
  getEditableActualNotes,
} from "@/lib/fee-calculator/actual-values";

export function ActualUnitsPanel({
  costs,
  data,
}: {
  costs: FeeCalculatorCost[];
  data: FeeCalculatorData;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Reales automáticos</CardTitle>
        <p className="text-muted-foreground text-sm">
          Se calculan desde partidos de {formatPeriod(data.previousPeriod)}. Usá el lápiz
          solo si necesitás corregir un valor puntual.
        </p>
      </CardHeader>
      <CardContent>
        {costs.length === 0 ? (
          <div className="border-border rounded-lg border border-dashed p-4">
            <h3 className="font-semibold">Sin reales automáticos</h3>
            <p className="text-muted-foreground mt-2 text-sm">
              No hay costos de cancha o DT cargados en {formatPeriod(data.previousPeriod)}
              {"."} Para generar ajustes en {formatPeriod(data.period)}, primero copiá o
              cargá esa estructura en el mes anterior.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {costs.map((cost) => (
              <ActualUnitsCard key={cost.id} cost={cost} data={data} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ActualUnitsCard({
  cost,
  data,
}: {
  cost: FeeCalculatorCost;
  data: FeeCalculatorData;
}) {
  const router = useRouter();
  const actual = data.actuals.find(
    (item) => item.costId === cost.id && item.period === data.previousPeriod,
  );
  const inferredUnits = getInferredActualUnits(cost, data);
  const finalActualUnits = actual?.actualUnits ?? inferredUnits ?? cost.forecastUnits;
  const forecastAmount = cost.amount * cost.forecastUnits;
  const finalActualAmount = getFinalActualAmount(cost, actual, finalActualUnits);
  const [isEditing, setIsEditing] = useState(false);
  const [actualUnits, setActualUnits] = useState(String(finalActualUnits));
  const [actualAmount, setActualAmount] = useState(String(finalActualAmount));
  const [notes, setNotes] = useState(getEditableActualNotes(actual));
  const [saving, setSaving] = useState(false);
  const sourceLabel = getActualSourceLabel(actual);
  const unitDifference = finalActualUnits - cost.forecastUnits;
  const amountDifference = finalActualAmount - forecastAmount;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);

    try {
      await saveFeeCalculatorActual({
        costId: cost.id,
        period: data.previousPeriod,
        actualUnits: Number(actualUnits),
        actualAmount: Number(parseLocalizedNumberInput(actualAmount)),
        notes,
      });
      router.refresh();
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border-border bg-background grid gap-4 rounded-lg border p-4">
      <LoadingModal open={saving} description={`Guardando real de ${cost.name}...`} />

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">{cost.name}</p>
          <p className="text-muted-foreground mt-1 text-xs">
            {getActualDetail(cost, data)}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Editar real de ${cost.name}`}
          onClick={() => {
            setActualUnits(String(finalActualUnits));
            setActualAmount(String(finalActualAmount));
            setNotes(getEditableActualNotes(actual));
            setIsEditing((current) => !current);
          }}
        >
          {isEditing ? <X /> : <Pencil />}
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm lg:grid-cols-3">
        <Info label={getForecastLabel(cost)} value={formatNumber(cost.forecastUnits)} />
        <Info label={getActualLabel(cost)} value={formatNumber(finalActualUnits)} />
        <Info label="Diferencia" value={formatSignedNumber(unitDifference)} />
        <Info label="Monto previsto" value={formatPreciseCurrency(forecastAmount)} />
        <Info label="Monto real" value={formatPreciseCurrency(finalActualAmount)} />
        <Info label="Diferencia $" value={formatSignedCurrency(amountDifference)} />
        <Info label="Origen" value={sourceLabel} />
      </div>

      {isEditing ? (
        <form className="grid gap-3" onSubmit={handleSubmit}>
          <label className="grid gap-2">
            <span className="text-sm font-medium">{getActualLabel(cost)}</span>
            <input
              type="number"
              min={0}
              step={0.5}
              value={actualUnits}
              onChange={(event) => setActualUnits(event.target.value)}
              className="border-input bg-card focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Monto real gastado</span>
            <input
              type="text"
              inputMode="decimal"
              value={actualAmount}
              onChange={(event) => setActualAmount(event.target.value)}
              className="border-input bg-card focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-medium">Nota</span>
            <input
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Corrección manual"
              className="border-input bg-card focus:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus:ring-2"
            />
          </label>
          <Button type="submit" size="sm" disabled={saving}>
            <Save />
            Guardar corrección
          </Button>
        </form>
      ) : null}
    </div>
  );
}
