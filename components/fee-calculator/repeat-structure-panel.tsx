import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type FeeCalculatorData } from "@/types/fee-calculator";
import { formatPeriod, formatShortPeriod } from "@/lib/fee-calculator/format";

export function RepeatStructurePanel({
  costsCount,
  data,
  isRepeating,
  message,
  onRepeat,
  onToggleMonth,
  periods,
  selectedPeriods,
}: {
  costsCount: number;
  data: FeeCalculatorData;
  isRepeating: boolean;
  message: string;
  onRepeat: () => void;
  onToggleMonth: (period: string) => void;
  periods: string[];
  selectedPeriods: string[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Repetir estructura</CardTitle>
        <p className="text-muted-foreground text-sm">
          Copia los costos activos de {formatPeriod(data.period)} como costos
          independientes en los meses elegidos.
        </p>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {periods.map((period) => {
            const checked = selectedPeriods.includes(period);

            return (
              <button
                key={period}
                type="button"
                onClick={() => onToggleMonth(period)}
                className={`rounded-md border px-3 py-2 text-left text-sm transition ${
                  checked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background hover:bg-muted"
                }`}
              >
                {formatShortPeriod(period)}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            disabled={isRepeating || selectedPeriods.length === 0 || costsCount === 0}
            onClick={onRepeat}
          >
            <Copy />
            Repetir en meses seleccionados
          </Button>
          <span className="text-muted-foreground text-sm">
            {costsCount} costos activos para copiar.
          </span>
          {message ? (
            <span className="text-primary text-sm font-medium">{message}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
