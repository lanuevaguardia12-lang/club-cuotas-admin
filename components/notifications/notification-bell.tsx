"use client";
import { type AuthUser } from "@/types/auth";
import { useState } from "react";
import { useNotificationInbox } from "@/components/notifications/use-notification-inbox";
import { useDevicePush } from "@/components/notifications/use-device-push";
import { Sheet, SheetTrigger, SheetContent, SheetHeading } from "@/components/ui/sheet";
import { LoadingModal } from "@/components/ui/loading-modal";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Bell, Send, BellOff } from "lucide-react";
import { getStatusText } from "@/lib/notifications/inbox/device";
import { Badge } from "@/components/ui/badge";
import { NotificationHistory } from "@/components/notifications/notification-history";

interface NotificationBellProps {
  hydrateDelayMs?: number;
  user: AuthUser;
}

export function NotificationBell({ hydrateDelayMs = 0, user }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loadingMessage, setLoadingMessage] = useState("");

  const inbox = useNotificationInbox(open, hydrateDelayMs, setMessage, setLoadingMessage);
  const { unreadCount } = inbox;
  const { status, subscribe, unsubscribe, sendTest } = useDevicePush(
    open,
    hydrateDelayMs,
    user,
    setMessage,
    setLoadingMessage,
  );
  const disabled =
    status === "checking" || status === "unsupported" || status === "unconfigured";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <LoadingModal open={Boolean(loadingMessage)} description={loadingMessage} />
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className={cn("relative", unreadCount > 0 ? "club-bell-attention" : undefined)}
        >
          <Bell />
          <span className="sr-only">Abrir notificaciones</span>
          {unreadCount > 0 ? (
            <span className="club-unread-ping bg-destructive text-destructive-foreground absolute -top-1 -right-1 grid min-h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-bold">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex w-full flex-col p-0 sm:max-w-md">
        <SheetHeading title="Notificaciones">
          Cuotas, recordatorios y votaciones del club.
        </SheetHeading>

        <div className="grid gap-4 overflow-y-auto px-5 py-4">
          <section className="club-animate-fade-up bg-muted/40 grid gap-3 rounded-md border p-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium">Estado del dispositivo</p>
                <p className="text-muted-foreground mt-1 text-xs">
                  {getStatusText(status)}
                </p>
              </div>
              <Badge variant={status === "subscribed" ? "success" : "secondary"}>
                {status === "subscribed" ? "Activo" : "Inactivo"}
              </Badge>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              {status === "subscribed" ? (
                <>
                  <Button type="button" size="sm" variant="outline" onClick={sendTest}>
                    <Send />
                    Probar
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={unsubscribe}>
                    <BellOff />
                    Desactivar
                  </Button>
                </>
              ) : (
                <Button type="button" size="sm" disabled={disabled} onClick={subscribe}>
                  <Bell />
                  Habilitar notificaciones
                </Button>
              )}
            </div>
            {message ? (
              <p className="club-animate-fade-up text-primary text-xs font-medium">
                {message}
              </p>
            ) : null}
          </section>

          <NotificationHistory {...inbox} user={user} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
