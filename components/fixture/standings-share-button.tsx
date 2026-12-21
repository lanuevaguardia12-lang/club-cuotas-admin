"use client";

import { type LeagueStandingRow } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { useState } from "react";
import { type PlateFormat } from "@/lib/fixture-plates/dimensions";
import { sharePlate, isShareAbort } from "@/lib/fixture-plates/share";
import { cn } from "@/lib/utils";
import { LoadingModal } from "@/components/ui/loading-modal";
import { Button } from "@/components/ui/button";
import { Share2, ImageDown } from "lucide-react";

interface StandingsShareButtonProps {
  categoryName?: string;
  className?: string;
  competitionName?: string;
  rows: LeagueStandingRow[];
  teamName: string;
  teamProfiles?: TeamProfile[];
}

export function StandingsShareButton({
  categoryName,
  className,
  competitionName,
  rows,
  teamName,
  teamProfiles = [],
}: StandingsShareButtonProps) {
  const [pendingFormat, setPendingFormat] = useState<PlateFormat | null>(null);
  const [message, setMessage] = useState("");

  async function handleShare(format: PlateFormat) {
    setPendingFormat(format);
    setMessage("");

    try {
      const { createStandingsBlob } =
        await import("@/lib/fixture-plates/standings/render");
      const blob = await createStandingsBlob(rows, format, {
        categoryName,
        competitionName,
        teamName,
        teamProfiles,
      });
      const formatLabel = format === "story" ? "story" : "publicacion";
      const fileName = `tabla-posiciones-${formatLabel}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      const resultType = await sharePlate(file, {
        text: "Tabla de posiciones de La Nueva Guardia",
        title: "Tabla de posiciones",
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

  if (rows.length === 0) {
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
      <div className="grid grid-cols-2 gap-2">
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
          Publicacion
        </Button>
      </div>
      {message ? (
        <p className="text-muted-foreground text-center text-xs font-medium">{message}</p>
      ) : null}
    </div>
  );
}
