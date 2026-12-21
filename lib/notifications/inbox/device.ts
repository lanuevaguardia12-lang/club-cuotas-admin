export type PushStatus =
  | "checking"
  | "unsupported"
  | "unconfigured"
  | "denied"
  | "default"
  | "subscribed"
  | "unsubscribed";

export function isPushSupported() {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    window.isSecureContext
  );
}

export function getStatusText(status: PushStatus) {
  const labels: Record<PushStatus, string> = {
    checking: "Chequeando compatibilidad de notificaciones...",
    default: "Habilitá notificaciones para recibir avisos en este dispositivo.",
    denied:
      "El navegador tiene bloqueadas las notificaciones. Revisá la configuración del sitio.",
    subscribed: "Este dispositivo puede recibir avisos aunque la app no esté abierta.",
    unconfigured: "Faltan las claves VAPID en variables de entorno.",
    unsupported: "Este navegador no soporta push notifications para esta instalación.",
    unsubscribed: "Habilitá notificaciones para recibir avisos en este dispositivo.",
  };

  return labels[status];
}

export function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = `${base64String}${padding}`.replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);

  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}
