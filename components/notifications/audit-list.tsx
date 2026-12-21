import { type NotificationAuditRow } from "@/lib/notifications/audit/rows";
import { Badge } from "@/components/ui/badge";
import {
  getDeliveryStatusVariant,
  getDeliveryStatusLabel,
} from "@/lib/notifications/audit/status";
import { formatDateTime } from "@/lib/notifications/format-date-time";
import { markNotificationReadAction } from "@/app/(dashboard)/notifications/actions";
import { Button } from "@/components/ui/button";
import { Clock3 } from "lucide-react";

export function NotificationAuditList({
  filteredRows,
}: {
  filteredRows: NotificationAuditRow[];
}) {
  return (
    <>
      {" "}
      {filteredRows.length > 0 ? (
        <div className="border-border overflow-x-auto rounded-md border">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left font-semibold">Jugador</th>
                <th className="px-3 py-2 text-left font-semibold">ID jugador</th>
                <th className="px-3 py-2 text-left font-semibold">Usuario</th>
                <th className="px-3 py-2 text-left font-semibold">Tipo</th>
                <th className="px-3 py-2 text-left font-semibold">Detalle</th>
                <th className="px-3 py-2 text-left font-semibold">Estado</th>
                <th className="px-3 py-2 text-center font-semibold">Intentos</th>
                <th className="px-3 py-2 text-left font-semibold">Fecha</th>
                <th className="px-3 py-2 text-left font-semibold">Error</th>
                <th className="px-3 py-2 text-right font-semibold">Lectura</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.slice(0, 250).map((row) => (
                <tr key={row.id} className="border-border border-t">
                  <td className="px-3 py-2 align-top">
                    <p className="font-medium">{row.playerName}</p>
                    <p className="text-muted-foreground mt-1 line-clamp-1 text-xs">
                      {row.title}
                    </p>
                  </td>
                  <td className="px-3 py-2 align-top font-mono text-xs">
                    {row.playerId}
                  </td>
                  <td className="px-3 py-2 align-top font-mono text-xs">{row.userId}</td>
                  <td className="px-3 py-2 align-top">
                    <Badge variant="outline">{row.typeLabel}</Badge>
                  </td>
                  <td className="px-3 py-2 align-top">
                    <p className="max-w-72">{row.detail}</p>
                    {row.referenceId ? (
                      <p className="text-muted-foreground mt-1 line-clamp-1 font-mono text-[0.68rem]">
                        {row.referenceId}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <Badge variant={getDeliveryStatusVariant(row.status)}>
                      {getDeliveryStatusLabel(row.status)}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-center align-top">{row.attempts}</td>
                  <td className="px-3 py-2 align-top">{formatDateTime(row.createdAt)}</td>
                  <td className="px-3 py-2 align-top">
                    <span className="text-muted-foreground line-clamp-2 max-w-64 text-xs">
                      {row.error || "-"}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-right align-top">
                    {row.notification.status === "unread" ? (
                      <form action={markNotificationReadAction}>
                        <input
                          type="hidden"
                          name="notificationId"
                          value={row.notification.id}
                        />
                        <Button size="sm" variant="outline">
                          Marcar leída
                        </Button>
                      </form>
                    ) : (
                      <Badge variant="secondary">{row.notification.status}</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredRows.length > 250 ? (
            <p className="text-muted-foreground border-border border-t px-3 py-2 text-xs">
              Se muestran los últimos 250 registros del filtro.
            </p>
          ) : null}
        </div>
      ) : (
        <div className="grid place-items-center py-12 text-center">
          <Clock3 className="text-muted-foreground size-8" aria-hidden="true" />
          <p className="mt-3 font-medium">Sin registros para este filtro</p>
          <p className="text-muted-foreground mt-1 max-w-md text-sm">
            Los próximos envíos van a guardar estado por jugador, partido o mes.
          </p>
        </div>
      )}
    </>
  );
}
