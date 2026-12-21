import type { useNotificationInbox } from "@/components/notifications/use-notification-inbox";
import { type AuthUser } from "@/types/auth";
import { Button } from "@/components/ui/button";
import {
  RefreshCw,
  Clock3,
  ExternalLink,
  Check,
  CheckCircle2,
  TriangleAlert,
  ShieldAlert,
  Info,
} from "lucide-react";
import { type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import {
  getNotificationToneClass,
  getNotificationStatusLabel,
  getNotificationAudienceLabel,
} from "@/lib/notifications/inbox/labels";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/notifications/format-date-time";
import { type NotificationType } from "@/types/premium";

export function NotificationHistory({
  notifications,
  unreadCount,
  historyLoading,
  loadHistory,
  markRead,
  user,
}: ReturnType<typeof useNotificationInbox> & { user: AuthUser }) {
  return (
    <section className="grid gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Historial de tu usuario</h2>
          <p className="text-muted-foreground mt-1 text-xs">
            Avisos recibidos por usuario, jugador o rol.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => void loadHistory()}
          disabled={historyLoading}
        >
          <RefreshCw
            className={historyLoading ? "animate-spin" : undefined}
            aria-hidden="true"
          />
          Actualizar
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="border-border bg-background rounded-md border p-3">
          <p className="text-muted-foreground text-xs font-medium">Nuevas</p>
          <p className="mt-1 text-lg font-semibold">{unreadCount}</p>
        </div>
        <div className="border-border bg-background rounded-md border p-3">
          <p className="text-muted-foreground text-xs font-medium">Total</p>
          <p className="mt-1 text-lg font-semibold">{notifications.length}</p>
        </div>
      </div>

      {notifications.length > 0 ? (
        notifications.map((notification, index) => (
          <article
            key={notification.id}
            style={
              {
                "--club-list-delay": `${Math.min(index, 10) * 35}ms`,
              } as CSSProperties
            }
            className={cn(
              "club-animate-list-in border-border bg-background grid gap-3 rounded-md border p-3 transition-[border-color,box-shadow,transform]",
              notification.status === "unread"
                ? "border-primary/40 shadow-sm"
                : undefined,
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 gap-3">
                <div
                  className={cn(
                    "mt-0.5 grid size-8 shrink-0 place-items-center rounded-md",
                    getNotificationToneClass(notification.type),
                  )}
                >
                  <NotificationTypeIcon type={notification.type} className="size-4" />
                </div>
                <div className="min-w-0">
                  {notification.notificationKind === "annual-mvp" && notification.url ? (
                    <a
                      href={notification.url}
                      className="hover:text-primary text-sm font-medium hover:underline"
                    >
                      {notification.title}
                    </a>
                  ) : (
                    <p className="text-sm font-medium">{notification.title}</p>
                  )}
                  <p className="text-muted-foreground mt-1 text-xs">
                    {notification.message}
                  </p>
                </div>
              </div>
              <Badge variant={notification.status === "unread" ? "warning" : "secondary"}>
                {getNotificationStatusLabel(notification.status)}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">
                {getNotificationAudienceLabel(notification, user)}
              </Badge>
              <span className="text-muted-foreground inline-flex items-center gap-1 text-xs">
                <Clock3 className="size-3" aria-hidden="true" />
                {formatDateTime(notification.createdAt)}
              </span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-muted-foreground text-xs">
                {notification.readAt
                  ? `Leída ${formatDateTime(notification.readAt)}`
                  : "Pendiente de lectura"}
              </p>
              <div className="flex gap-2">
                {notification.url ? (
                  <Button asChild size="sm" variant="outline">
                    <a href={notification.url}>
                      <ExternalLink />
                      {notification.notificationKind === "annual-mvp"
                        ? "Ir a votar"
                        : "Abrir"}
                    </a>
                  </Button>
                ) : null}
                {notification.status === "unread" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void markRead(notification.id)}
                  >
                    <Check />
                    Leída
                  </Button>
                ) : null}
              </div>
            </div>
          </article>
        ))
      ) : historyLoading ? (
        <div className="border-border rounded-md border border-dashed p-4 text-sm">
          <p className="flex items-center gap-2 font-medium">
            <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
            Cargando historial...
          </p>
        </div>
      ) : (
        <div className="border-border rounded-md border border-dashed p-4 text-sm">
          <p className="font-medium">Todavía no hay notificaciones.</p>
          <p className="text-muted-foreground mt-1 text-xs">
            Cuando haya cuotas impagas o votaciones MVP disponibles van a aparecer acá.
          </p>
        </div>
      )}
    </section>
  );
}

function NotificationTypeIcon({
  className,
  type,
}: {
  className?: string;
  type: NotificationType;
}) {
  if (type === "success") {
    return <CheckCircle2 className={className} aria-hidden="true" />;
  }

  if (type === "warning") {
    return <TriangleAlert className={className} aria-hidden="true" />;
  }

  if (type === "danger") {
    return <ShieldAlert className={className} aria-hidden="true" />;
  }

  return <Info className={className} aria-hidden="true" />;
}
