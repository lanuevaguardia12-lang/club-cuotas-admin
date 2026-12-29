"use client";

import {
  type PhotoResultShareFormat,
  type ResultShareFormat,
  getFormatFileLabel,
  isSupportedResultPhotoFile,
  getFormatDisplayName,
} from "@/lib/fixture-plates/result/format";
import { type LeagueFixtureMatch } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { useRef, useState, type ChangeEvent } from "react";
import { getResultView } from "@/lib/fixture-plates/result/result";
import {
  slugify,
  downloadBlob,
  sharePlate,
  isShareAbort,
} from "@/lib/fixture-plates/share";
import { cn } from "@/lib/utils";
import { LoadingModal } from "@/components/ui/loading-modal";
import { Button } from "@/components/ui/button";
import { Share2, ImageDown } from "lucide-react";

interface PreparedPhotoShare {
  file: File;
  format: PhotoResultShareFormat;
  text: string;
  title: string;
}

interface MatchResultShareButtonProps {
  backgroundImageSrc?: string;
  className?: string;
  match: LeagueFixtureMatch;
  showAdminFormats?: boolean;
  teamName: string;
  teamProfiles?: TeamProfile[];
}

export function MatchResultShareButton({
  backgroundImageSrc,
  className,
  match,
  showAdminFormats = false,
  teamName,
  teamProfiles = [],
}: MatchResultShareButtonProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoFormatToShare, setPhotoFormatToShare] =
    useState<PhotoResultShareFormat | null>(null);
  const [preparedPhotoShare, setPreparedPhotoShare] = useState<PreparedPhotoShare | null>(
    null,
  );
  const [pendingFormat, setPendingFormat] = useState<ResultShareFormat | null>(null);
  const [message, setMessage] = useState("");
  const canShareResult =
    match.status === "played" &&
    typeof match.localScore === "number" &&
    typeof match.visitorScore === "number";

  async function handleShare(format: ResultShareFormat, selectedBackgroundSrc?: string) {
    setPendingFormat(format);
    setMessage("");
    setPreparedPhotoShare(null);

    try {
      const result = getResultView(match, teamName, teamProfiles);
      const { createMatchResultBlob } =
        await import("@/lib/fixture-plates/result/render");
      const blob = await createMatchResultBlob(
        match,
        teamName,
        format,
        teamProfiles,
        selectedBackgroundSrc ?? backgroundImageSrc,
      );
      const formatLabel = getFormatFileLabel(format);
      const fileName = `resultado-${formatLabel}-${slugify(result.rivalName)}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      const resultType = await sharePlate(file, {
        text: `Resultado final: ${result.localName} ${result.localScore}-${result.visitorScore} ${result.visitorName}`,
        title: "Resultado final",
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

  function requestPhotoAndShare(format: PhotoResultShareFormat) {
    setMessage("");
    setPreparedPhotoShare(null);
    setPhotoFormatToShare(format);

    if (photoInputRef.current) {
      photoInputRef.current.value = "";
      photoInputRef.current.click();
    }
  }

  async function handlePhotoInputChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    const format = photoFormatToShare;

    setPhotoFormatToShare(null);

    if (!format || !file) {
      return;
    }

    if (!isSupportedResultPhotoFile(file)) {
      setMessage("Formato no soportado. Usá una foto JPG, PNG o WebP.");
      input.value = "";
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    try {
      setPendingFormat(format);
      setMessage("");

      const result = getResultView(match, teamName, teamProfiles);
      const { createMatchResultBlob } =
        await import("@/lib/fixture-plates/result/render");
      const blob = await createMatchResultBlob(
        match,
        teamName,
        format,
        teamProfiles,
        objectUrl,
      );
      const formatLabel = getFormatFileLabel(format);
      const fileName = `resultado-${formatLabel}-${slugify(result.rivalName)}.png`;

      setPreparedPhotoShare({
        file: new File([blob], fileName, { type: "image/png" }),
        format,
        text: `Resultado final: ${result.localName} ${result.localScore}-${result.visitorScore} ${result.visitorName}`,
        title: "Resultado final",
      });
      setMessage(
        `Foto lista. Tocá Compartir ${getFormatDisplayName(format)} para abrir el menú.`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo generar la placa.");
    } finally {
      setPendingFormat(null);
      URL.revokeObjectURL(objectUrl);
      input.value = "";
    }
  }

  async function handlePreparedPhotoShare() {
    if (!preparedPhotoShare) {
      return;
    }

    setMessage("");

    try {
      const resultType = await sharePlate(preparedPhotoShare.file, {
        text: preparedPhotoShare.text,
        title: preparedPhotoShare.title,
      });
      setMessage(
        resultType === "shared" ? "Placa lista para compartir." : "Imagen descargada.",
      );
    } catch (error) {
      if (isShareAbort(error)) {
        return;
      }

      if (isShareNotAllowed(error)) {
        downloadBlob(preparedPhotoShare.file, preparedPhotoShare.file.name);
        setMessage("El navegador bloqueó compartir directo. Descargué la imagen.");
        return;
      }

      setMessage(
        error instanceof Error ? error.message : "No se pudo compartir la placa.",
      );
    }
  }

  if (!canShareResult) {
    return null;
  }

  return (
    <div className={cn("grid gap-2", className)}>
      <input
        ref={photoInputRef}
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => void handlePhotoInputChange(event)}
        type="file"
      />
      <LoadingModal
        open={Boolean(pendingFormat)}
        description={
          pendingFormat ? `Preparando ${getFormatDisplayName(pendingFormat)}...` : ""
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
        {showAdminFormats ? (
          <>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={Boolean(pendingFormat)}
              onClick={() => requestPhotoAndShare("story-photo")}
            >
              <Share2 />
              Story 2
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={Boolean(pendingFormat)}
              onClick={() => requestPhotoAndShare("post-photo")}
            >
              <ImageDown />
              Publicación 2
            </Button>
          </>
        ) : null}
      </div>
      {preparedPhotoShare ? (
        <div className="bg-muted/50 grid gap-2 rounded-md border p-2">
          <p className="text-muted-foreground text-center text-xs font-medium">
            {`La ${getFormatDisplayName(preparedPhotoShare.format)} ya está generada.`}
          </p>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={Boolean(pendingFormat)}
            onClick={() => void handlePreparedPhotoShare()}
          >
            <Share2 />
            {`Compartir ${getFormatDisplayName(preparedPhotoShare.format)}`}
          </Button>
        </div>
      ) : null}
      {message ? (
        <p className="text-muted-foreground text-center text-xs font-medium">{message}</p>
      ) : null}
    </div>
  );
}

function isShareNotAllowed(error: unknown) {
  return (
    error instanceof DOMException &&
    (error.name === "NotAllowedError" ||
      error.message.toLowerCase().includes("not allowed"))
  );
}
