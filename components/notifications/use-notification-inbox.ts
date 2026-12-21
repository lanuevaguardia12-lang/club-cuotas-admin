import { type AppNotification } from "@/types/premium";
import { useRef, useState, useCallback, useEffect } from "react";

interface NotificationHistoryResponse {
  notifications: AppNotification[];
  unreadCount: number;
}

/** Carga la campana al abrirla o al terminar la espera inicial. Evita reintentos automáticos si falla la lectura. */
export function useNotificationInbox(
  open: boolean,
  hydrateDelayMs: number,
  setMessage: (text: string) => void,
  setLoadingMessage: (text: string) => void,
) {
  const loaded = useRef(false);
  const attempted = useRef(false);
  const requestId = useRef(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const loadHistory = useCallback(async () => {
    const id = ++requestId.current;
    setHistoryLoading(true);

    try {
      const response = await fetch("/api/notifications", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("No se pudo cargar el historial.");
      }

      const data = (await response.json()) as NotificationHistoryResponse;
      if (requestId.current !== id) return;
      loaded.current = true;
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      if (requestId.current === id)
        setMessage("No se pudo cargar el historial de notificaciones.");
    } finally {
      if (requestId.current === id) setHistoryLoading(false);
    }
  }, [setMessage]);

  useEffect(() => {
    if (open) {
      void loadHistory();
      return;
    }
    attempted.current = false;
    if (loaded.current) return;
    const timer = window.setTimeout(() => void loadHistory(), hydrateDelayMs);
    return () => window.clearTimeout(timer);
  }, [hydrateDelayMs, loadHistory, open]);
  const markAllRead = useCallback(async () => {
    if (markingAllRead || unreadCount <= 0) {
      return;
    }

    setMarkingAllRead(true);

    const readAt = new Date().toISOString();

    setNotifications((current) =>
      current.map((notification) =>
        notification.status === "unread"
          ? {
              ...notification,
              readAt,
              status: "read",
            }
          : notification,
      ),
    );
    setUnreadCount(0);

    try {
      const response = await fetch("/api/notifications", {
        body: JSON.stringify({ markAll: true }),
        headers: {
          "content-type": "application/json",
        },
        method: "PATCH",
      });

      if (!response.ok) {
        throw new Error("No se pudieron marcar como leídas.");
      }

      await loadHistory();
    } catch {
      setMessage("No se pudieron marcar las notificaciones como leídas.");
      await loadHistory();
    } finally {
      setMarkingAllRead(false);
    }
  }, [loadHistory, markingAllRead, unreadCount, setMessage]);

  useEffect(() => {
    if (
      open &&
      !historyLoading &&
      unreadCount > 0 &&
      !attempted.current &&
      !markingAllRead
    ) {
      attempted.current = true;
      void markAllRead();
    }
  }, [open, historyLoading, unreadCount, markAllRead, markingAllRead]);
  async function markRead(notificationId: string) {
    setLoadingMessage("Actualizando notificación...");

    try {
      const response = await fetch("/api/notifications", {
        body: JSON.stringify({ notificationId }),
        headers: {
          "content-type": "application/json",
        },
        method: "PATCH",
      });

      if (!response.ok) {
        throw new Error("No se pudo marcar como leída.");
      }

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? {
                ...notification,
                readAt: new Date().toISOString(),
                status: "read",
              }
            : notification,
        ),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
      await loadHistory();
    } catch {
      setMessage("No se pudo marcar la notificación como leída.");
    } finally {
      setLoadingMessage("");
    }
  }

  return { notifications, unreadCount, historyLoading, loadHistory, markRead };
}
