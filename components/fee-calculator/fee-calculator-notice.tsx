import { Card, CardContent } from "@/components/ui/card";
import {
  type FeeCalculatorData,
  type FeePlayerCalculation,
} from "@/types/fee-calculator";
import { formatPeriod } from "@/lib/fee-calculator/format";

export function FeeCalculatorNotice({
  data,
  rows,
}: {
  data: FeeCalculatorData;
  rows: FeePlayerCalculation[];
}) {
  if (data.source.status === "error") {
    return null;
  }

  if (rows.length === 0) {
    const hasPlayers = data.players.length > 0;

    return (
      <Card className="border-destructive/30 bg-destructive/10">
        <CardContent className="p-5">
          <h2 className="text-destructive font-semibold">
            {hasPlayers ? "No hay jugadores activos" : "No hay jugadores en el ABM"}
          </h2>
          <p className="text-destructive/90 mt-2 text-sm">
            {hasPlayers
              ? `Hay ${data.players.length} jugadores cargados, pero ninguno está activo para ${formatPeriod(data.period)}. Activá al menos uno desde el panel de jugadores del calculador.`
              : "El calculador usa los jugadores guardados en la aplicación. Cargá o revisá el padrón desde la sección Jugadores."}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (data.summary.activeCosts === 0 || data.summary.plannedCurrentQuota === 0) {
    return (
      <Card className="border-[#f4ce0f]/50 bg-[#f4ce0f]/10">
        <CardContent className="p-5">
          <h2 className="font-semibold text-[#7a6500] dark:text-[#f4ce0f]">
            Jugadores activos, faltan costos activos
          </h2>
          <p className="mt-2 text-sm text-[#6c5a00] dark:text-[#f4ce0f]/90">
            Ya hay {rows.length} jugadores activos. Para ver cuánto le queda pagar a cada
            uno, cargá costos para {formatPeriod(data.period)} con monto, cantidad
            estimada y cantidad de personas.
          </p>
        </CardContent>
      </Card>
    );
  }

  return null;
}
