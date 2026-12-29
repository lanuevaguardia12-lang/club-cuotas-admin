"use client";

import { type LeagueFixtureMatch, type LeagueStandingRow } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { useState } from "react";
import { type PlateFormat } from "@/lib/fixture-plates/dimensions";
import { slugify, sharePlate, isShareAbort } from "@/lib/fixture-plates/share";
import { getMatchRival } from "@/lib/fixture-plates/next/rival";
import { getTeamDisplayName } from "@/lib/team-profiles";
import { cn } from "@/lib/utils";
import { LoadingModal } from "@/components/ui/loading-modal";
import { Button } from "@/components/ui/button";
import { Share2, ImageDown } from "lucide-react";

interface NextMatchShareButtonProps {
  className?: string;
  match: LeagueFixtureMatch;
  matches?: LeagueFixtureMatch[];
  standings?: LeagueStandingRow[];
  teamName: string;
  teamProfiles?: TeamProfile[];
}

export function NextMatchShareButton({
  className,
  match,
  matches = [],
  standings = [],
  teamName,
  teamProfiles = [],
}: NextMatchShareButtonProps) {
  const [pendingFormat, setPendingFormat] = useState<PlateFormat | null>(null);
  const [message, setMessage] = useState("");
  const canShareNextMatch = match.status === "pending" && !match.involvesBye;

  async function handleShare(format: PlateFormat) {
    setPendingFormat(format);
    setMessage("");

    try {
      const { createNextMatchBlob } = await import("@/lib/fixture-plates/next/render");
      const blob = await createNextMatchBlob(
        match,
        format,
        matches,
        standings,
        teamName,
        teamProfiles,
      );
      const formatLabel = format === "story" ? "story" : "publicacion";
      const fileName = `proximo-partido-${formatLabel}-${slugify(getMatchRival(match, teamName))}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      const resultType = await sharePlate(file, {
        text: `Proximo partido: ${getTeamDisplayName(
          teamProfiles,
          match.localTeam,
        )} vs ${getTeamDisplayName(teamProfiles, match.visitorTeam)}`,
        title: "Proximo partido",
      });
      setMessage(
        resultType === "shared" ? "Placa lista para compartir." : "Imagen descargada.",
      );
    } catch (error) {
      if (isShareAbort(error)) {
        return;
      }

      setMessage(error instanceof Error ? error.message : "No se pudo generar la placa.");
    } finally {
      setPendingFormat(null);
    }
  }

  if (!canShareNextMatch) {
    return null;
  }

  return (
    <div className={cn("grid gap-2", className)}>
      <LoadingModal
        open={Boolean(pendingFormat)}
        description={
          pendingFormat === "post" ? "Preparando publicacion..." : "Preparando story..."
        }
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8.5rem),1fr))] gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={Boolean(pendingFormat)}
          onClick={() => void handleShare("story")}
        >
          <Share2 />
          Story
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={Boolean(pendingFormat)}
          onClick={() => void handleShare("post")}
        >
          <ImageDown />
          Publicación
        </Button>
      </div>
      {message ? (
        <p className="text-muted-foreground text-center text-xs font-medium">{message}</p>
      ) : null}
    </div>
  );
}
