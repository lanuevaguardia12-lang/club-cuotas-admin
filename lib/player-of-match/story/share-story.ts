import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import type { TeamProfile } from "@/types/teams";
import { createMvpStoryBlob } from "@/lib/player-of-match/story/create-image";

async function getRanking(matchId: string) {
  const response = await fetch(
    "/api/player-of-match/ranking-story?" + new URLSearchParams({ matchId }),
    { cache: "no-store" },
  );
  if (!response.ok || response.headers.get("content-type") !== "image/png")
    throw new Error(
      response.status === 403
        ? "Solo un administrador puede exportar el ranking."
        : "No se pudo descargar el ranking. Volvé a intentarlo.",
    );
  return response.blob();
}

export async function shareStory(
  match: PlayerOfMatchMatch,
  teams: TeamProfile[],
  ranking: boolean,
) {
  const blob = ranking
    ? await getRanking(match.id)
    : await createMvpStoryBlob(match, teams);
  const rival = match.rival
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const name = (ranking ? "ranking-" : "mvp-") + (rival || "partido") + ".png";
  const file = new File([blob], name, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "MVP vs " + match.rival });
      return "Historia compartida.";
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return "";
      // Some browsers expire transient share permission while preparing the PNG.
    }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return "Imagen descargada.";
}
