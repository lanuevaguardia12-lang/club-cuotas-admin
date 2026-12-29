"use client";
import { ChartNoAxesColumn, Share2 } from "lucide-react";
import { useState } from "react";
import { LoadingModal } from "@/components/ui/loading-modal";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import type { TeamProfile } from "@/types/teams";

export function MvpStoryShareButton({
  match,
  teamProfiles,
  canManage,
}: {
  match: PlayerOfMatchMatch;
  teamProfiles: TeamProfile[];
  canManage: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function share(ranking: boolean) {
    if (pending || (ranking && !canManage)) return;
    setPending(true);
    setMessage("");
    try {
      const { shareStory } = await import("@/lib/player-of-match/story/share-story");
      setMessage(await shareStory(match, teamProfiles, ranking));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No se pudo generar la historia.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <>
      <button type="button" disabled={pending} onClick={() => void share(false)}>
        <Share2 size={16} />
        Compartir
      </button>
      {canManage && (
        <button type="button" disabled={pending} onClick={() => void share(true)}>
          <ChartNoAxesColumn size={16} />
          Exportar ranking a historia
        </button>
      )}
      {message && (
        <p role="status" className="text-center text-xs">
          {message}
        </p>
      )}
      <LoadingModal open={pending} description="Preparando historia…" />
    </>
  );
}
