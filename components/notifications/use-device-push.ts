import { type AuthUser } from "@/types/auth";
import { useState, useEffect } from "react";
import {
  type PushStatus,
  isPushSupported,
  urlBase64ToUint8Array,
} from "@/lib/notifications/inbox/device";

interface PushConfigResponse {
  configured: boolean;
  publicKey: string;
}

/** Consulta el dispositivo sin solicitar permisos hasta que el usuario elija habilitarlos. */
export function useDevicePush(
  open: boolean,
  hydrateDelayMs: number,
  user: AuthUser,
  setMessage: (text: string) => void,
  setLoadingMessage: (text: string) => void,
) {
  const [status, setStatus] = useState<PushStatus>("checking");
  const [publicKey, setPublicKey] = useState("");
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    let active = true;
    let timeoutId: number | undefined;

    async function hydrate() {
      if (!isPushSupported()) {
        if (active) {
          setStatus("unsupported");
          setHydrated(true);
        }
        return;
      }

      const config = await fetch("/api/push/subscriptions")
        .then((response) => response.json() as Promise<PushConfigResponse>)
        .catch(() => ({ configured: false, publicKey: "" }));

      if (!active) {
        return;
      }

      if (!config.configured || !config.publicKey) {
        setStatus("unconfigured");
        setHydrated(true);
        return;
      }

      setPublicKey(config.publicKey);

      if (Notification.permission === "denied") {
        setStatus("denied");
        setHydrated(true);
        return;
      }

      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();

        if (!active) {
          return;
        }

        setStatus(subscription ? "subscribed" : "unsubscribed");
        setHydrated(true);
      } catch {
        setStatus("unsupported");
        setHydrated(true);
      }
    }

    if (hydrated) {
      return;
    }

    if (hydrateDelayMs > 0 && !open) {
      timeoutId = window.setTimeout(() => void hydrate(), hydrateDelayMs);
    } else {
      void hydrate();
    }

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
    };
  }, [hydrateDelayMs, hydrated, open]);

  async function subscribe() {
    setMessage("");
    setLoadingMessage("Activando notificaciones...");

    try {
      if (!isPushSupported()) {
        setStatus("unsupported");
        return;
      }

      const permission = await Notification.requestPermission();

      if (permission === "denied") {
        setStatus("denied");
        return;
      }

      if (permission !== "granted") {
        setStatus("default");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          applicationServerKey: urlBase64ToUint8Array(publicKey),
          userVisibleOnly: true,
        }));

      const response = await fetch("/api/push/subscriptions", {
        body: JSON.stringify({
          ...subscription.toJSON(),
          playerId: user.playerId,
        }),
        headers: {
          "content-type": "application/json",
        },
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("No se pudo guardar la suscripción.");
      }

      setStatus("subscribed");
      setMessage("Notificaciones habilitadas en este dispositivo.");
    } catch {
      setMessage("No se pudieron habilitar las notificaciones.");
    } finally {
      setLoadingMessage("");
    }
  }

  async function unsubscribe() {
    setMessage("");
    setLoadingMessage("Desactivando notificaciones...");

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await fetch("/api/push/subscriptions", {
          body: JSON.stringify({ endpoint: subscription.endpoint }),
          headers: {
            "content-type": "application/json",
          },
          method: "DELETE",
        });
        await subscription.unsubscribe();
      }

      setStatus("unsubscribed");
      setMessage("Notificaciones desactivadas en este dispositivo.");
    } catch {
      setMessage("No se pudieron desactivar las notificaciones.");
    } finally {
      setLoadingMessage("");
    }
  }

  async function sendTest() {
    setMessage("");
    setLoadingMessage("Enviando notificación de prueba...");

    try {
      const response = await fetch("/api/push/test", { method: "POST" });

      if (!response.ok) {
        throw new Error("No se pudo enviar la prueba.");
      }

      setMessage("Notificación de prueba enviada.");
    } catch {
      setMessage("No se pudo enviar la prueba.");
    } finally {
      setLoadingMessage("");
    }
  }

  return { status, subscribe, unsubscribe, sendTest };
}
