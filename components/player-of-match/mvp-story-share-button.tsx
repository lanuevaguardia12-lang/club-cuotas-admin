"use client";

import { Share2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LoadingModal } from "@/components/ui/loading-modal";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { type TeamProfile } from "@/types/teams";

interface MvpStoryShareButtonProps {
  disabled?: boolean;
  match: PlayerOfMatchMatch;
  teamProfiles?: TeamProfile[];
}

export function MvpStoryShareButton({
  disabled = false,
  match,
  teamProfiles = [],
}: MvpStoryShareButtonProps) {
  const [isPending, setIsPending] = useState(false);
  const [message, setMessage] = useState("");

  async function handleShare() {
    setIsPending(true);
    setMessage("");

    try {
      const { createMvpStoryBlob } =
        await import("@/lib/player-of-match/story/create-image");
      const blob = await createMvpStoryBlob(match, teamProfiles);
      const fileName = `mvp-${slugify(match.rival || "partido")}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          text: `MVP del partido vs ${match.rival}`,
          title: "MVP del partido",
        });
        setMessage("Story lista para compartir.");
      } else {
        downloadBlob(blob, fileName);
        setMessage("Imagen descargada.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo generar la story.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="grid gap-2">
      <LoadingModal open={isPending} description="Preparando story..." />
      <Button
        type="button"
        variant="secondary"
        disabled={disabled || isPending}
        onClick={() => void handleShare()}
      >
        <Share2 />
        Compartir en Instagram Stories
      </Button>
      {message ? (
        <p className="text-primary-foreground/80 text-center text-xs font-medium">
          {message}
        </p>
      ) : null}
    </div>
  );
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
