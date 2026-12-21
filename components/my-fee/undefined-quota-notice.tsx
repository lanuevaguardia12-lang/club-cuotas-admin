import { Badge } from "@/components/ui/badge";
import { formatPeriod } from "@/lib/player-profile";
import { type PlayerYearMonth } from "@/types/dashboard";

export function UndefinedQuotaNotice({ month }: { month: PlayerYearMonth }) {
  return (
    <div className="grid gap-2 rounded-md border border-dashed border-[#f4ce0f]/50 bg-[#f4ce0f]/10 p-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium">Cuota sin definir</p>
          <p className="text-muted-foreground mt-1 text-xs">
            El monto mostrado para {formatPeriod(month.period)} es parcial. Todavía no
            conviene registrar el pago hasta cerrar costos y ajustes reales.
          </p>
        </div>
        <Badge variant="warning">Monto parcial</Badge>
      </div>
      {month.quotaStatusReason ? (
        <p className="text-muted-foreground text-xs">{month.quotaStatusReason}</p>
      ) : null}
    </div>
  );
}
