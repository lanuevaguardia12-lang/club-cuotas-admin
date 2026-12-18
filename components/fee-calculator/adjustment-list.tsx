import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  type FeeCalculatorAdjustment,
  type FeeCalculatorData,
} from "@/types/fee-calculator";
import { EmptyTableState, TableHead } from "@/components/fee-calculator/table-parts";
import { Info } from "@/components/fee-calculator/amount-with-help";
import {
  formatPreciseCurrency,
  formatSignedCurrency,
  formatNumber,
  formatSignedNumber,
  formatPeriod,
} from "@/lib/fee-calculator/format";

export function AdjustmentList({ data }: { data: FeeCalculatorData }) {
  const adjustments = data.adjustments;

  return (
    <section className="grid gap-3">
      <div>
        <h2 className="text-lg font-semibold">Ajustes automáticos</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Diferencia entre lo pronosticado y lo real de{" "}
          {formatPeriod(data.previousPeriod)}. Impacta en la cuota de{" "}
          {formatPeriod(data.period)}.
        </p>
      </div>

      {adjustments.length === 0 ? (
        <EmptyTableState
          title="Sin ajustes para aplicar"
          description={`Se leyeron ${data.summary.totalLocalMatchesPreviousPeriod} canchas locales y ${formatNumber(data.summary.coachHoursPreviousPeriod)} h DT de ${formatPeriod(data.previousPeriod)}. Para generar ajuste tiene que existir un costo Cancha o Director técnico vigente en ese mes con una cantidad o monto real distinto a lo pronosticado.`}
        />
      ) : (
        <div className="border-border bg-card hidden overflow-hidden rounded-lg border md:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-sm">
              <thead className="bg-muted/60">
                <tr className="border-border border-b">
                  <TableHead>Concepto</TableHead>
                  <TableHead>Periodo real</TableHead>
                  <TableHead>Previsto</TableHead>
                  <TableHead>Real</TableHead>
                  <TableHead>Monto previsto</TableHead>
                  <TableHead>Monto real</TableHead>
                  <TableHead>Diferencia</TableHead>
                  <TableHead>Impacto por jugador</TableHead>
                </tr>
              </thead>
              <tbody>
                {adjustments.map((adjustment) => (
                  <tr
                    key={adjustment.id}
                    className="border-border border-b last:border-b-0"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium">{adjustment.name}</div>
                      <p className="text-muted-foreground text-xs">
                        {adjustment.sourceCostName}
                      </p>
                    </td>
                    <td className="px-4 py-3">{formatPeriod(adjustment.period)}</td>
                    <td className="px-4 py-3">
                      {formatNumber(adjustment.forecastUnits)}
                    </td>
                    <td className="px-4 py-3">{formatNumber(adjustment.actualUnits)}</td>
                    <td className="px-4 py-3">
                      {formatPreciseCurrency(adjustment.forecastAmount)}
                    </td>
                    <td className="px-4 py-3">
                      {formatPreciseCurrency(adjustment.actualAmount)}
                    </td>
                    <td className="px-4 py-3">
                      {formatSignedNumber(adjustment.unitDifference)}
                    </td>
                    <td className="px-4 py-3">
                      <AdjustmentAmountBadge adjustment={adjustment} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adjustments.length > 0 ? (
        <div className="grid gap-3 md:hidden">
          {adjustments.map((adjustment) => (
            <Card key={adjustment.id}>
              <CardContent className="grid gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{adjustment.name}</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {formatPeriod(adjustment.period)} · {adjustment.sourceCostName}
                    </p>
                  </div>
                  <AdjustmentAmountBadge adjustment={adjustment} />
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info label="Previsto" value={formatNumber(adjustment.forecastUnits)} />
                  <Info label="Real" value={formatNumber(adjustment.actualUnits)} />
                  <Info
                    label="Monto previsto"
                    value={formatPreciseCurrency(adjustment.forecastAmount)}
                  />
                  <Info
                    label="Monto real"
                    value={formatPreciseCurrency(adjustment.actualAmount)}
                  />
                  <Info
                    label="Diferencia"
                    value={formatSignedNumber(adjustment.unitDifference)}
                  />
                  <Info label="Divide" value={String(adjustment.splitBetween)} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function AdjustmentAmountBadge({ adjustment }: { adjustment: FeeCalculatorAdjustment }) {
  const isPositive = adjustment.variance > 0;

  return (
    <Badge variant={isPositive ? "danger" : "success"}>
      {formatSignedCurrency(adjustment.variance)}
    </Badge>
  );
}
