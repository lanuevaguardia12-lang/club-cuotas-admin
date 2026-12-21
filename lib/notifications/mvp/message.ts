import "server-only";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { type PlayerOfMatchNotificationStage } from "@/lib/notifications/mvp/types";

export function buildMvpNotificationContent(
  match: PlayerOfMatchMatch,
  stage: PlayerOfMatchNotificationStage,
) {
  if (stage === "closing") {
    return {
      title: "Últimas 2 horas para votar",
      message: `En 2 horas cierra la votación del MVP vs ${match.rival}. Hacé clic y votá.`,
    };
  }

  if (stage === "midpoint") {
    return {
      title: "Aún no votaste al MVP",
      message: `Aún no votaste al MVP del partido vs ${match.rival}. Hacé clic y votá.`,
    };
  }

  return {
    title: "Ya podés votar al MVP",
    message: `Ya podés votar al MVP del partido vs ${match.rival}. Hacé clic y votá.`,
  };
}

export function formatMvpMatchLabel(match: PlayerOfMatchMatch) {
  return `${match.date} · ${match.sourceType.toUpperCase()} · vs ${match.rival}`;
}
