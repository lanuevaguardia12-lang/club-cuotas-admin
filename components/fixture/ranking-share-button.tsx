"use client";

import { type RankingShareRow } from "@/lib/fixture-plates/ranking/rows";
import { type TeamProfile } from "@/types/teams";
import { useState } from "react";
import { type PlateFormat } from "@/lib/fixture-plates/dimensions";
import { sharePlate, isShareAbort } from "@/lib/fixture-plates/share";
import { cn } from "@/lib/utils";
import { LoadingModal } from "@/components/ui/loading-modal";
import { Button } from "@/components/ui/button";
import { Share2, ImageDown } from "lucide-react";

const MAX_EXPORT_ROWS = 10;

interface RankingShareButtonProps {
  showSponsors?: boolean;
  className?: string;
  filePrefix: string;
  primaryLabel: string;
  rows: RankingShareRow[];
  secondaryLabel?: string;
  shareText: string;
  shareTitle: string;
  subtitle?: string;
  teamName: string;
  teamProfiles?: TeamProfile[];
  title: string;
  valueLabel: string;
}

export function RankingShareButton({
  className,
  showSponsors = false,
  filePrefix,
  primaryLabel,
  rows,
  secondaryLabel,
  shareText,
  shareTitle,
  subtitle,
  teamName,
  teamProfiles = [],
  title,
  valueLabel,
}: RankingShareButtonProps) {
  const [pendingFormat, setPendingFormat] = useState<PlateFormat | null>(null);
  const [message, setMessage] = useState("");
  const exportRows = rows.slice(0, MAX_EXPORT_ROWS);

  async function handleShare(format: PlateFormat) {
    setPendingFormat(format);
    setMessage("");

    try {
      const { createRankingBlob } = await import("@/lib/fixture-plates/ranking/render");
      const blob = await createRankingBlob(exportRows, format, showSponsors, {
        primaryLabel,
        secondaryLabel,
        subtitle,
        teamName,
        teamProfiles,
        title,
        valueLabel,
      });
      const formatLabel = format === "story" ? "story" : "publicacion";
      const fileName = `${filePrefix}-${formatLabel}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      const resultType = await sharePlate(file, {
        text: shareText,
        title: shareTitle,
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

  if (exportRows.length === 0) {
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
export type { RankingShareRow } from "@/lib/fixture-plates/ranking/rows";
