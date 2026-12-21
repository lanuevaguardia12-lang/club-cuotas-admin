"use client";

import { type LeagueFixtureMatch, type FixturePlayerOption } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { useRouter } from "next/navigation";
import {
  formatConvocationListText,
  parseConvocationText,
} from "@/lib/fixture-plates/convocation/roster";
import { useState, useMemo, useEffect } from "react";
import { type PlateFormat } from "@/lib/fixture-plates/dimensions";
import { getMatchRival } from "@/lib/fixture-plates/convocation/names";
import { updateFixtureMatchConvocation } from "@/app/(dashboard)/fixture/actions";
import { toDateTimeLocalValue } from "@/lib/fixture-plates/convocation/match";
import { slugify, sharePlate, isShareAbort } from "@/lib/fixture-plates/share";
import { cn } from "@/lib/utils";
import { LoadingModal } from "@/components/ui/loading-modal";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  TriangleAlert,
  Save,
  Share2,
  ImageDown,
  UsersRound,
} from "lucide-react";

interface MatchConvocationButtonProps {
  className?: string;
  coachName?: string;
  match: LeagueFixtureMatch;
  playerOptions: FixturePlayerOption[];
  teamName: string;
  teamProfiles?: TeamProfile[];
}

export function MatchConvocationButton({
  className,
  coachName = "",
  match,
  playerOptions,
  teamName,
  teamProfiles = [],
}: MatchConvocationButtonProps) {
  const router = useRouter();
  const savedListText = formatConvocationListText(match.convokedPlayerNames ?? []);
  const [open, setOpen] = useState(false);
  const [listText, setListText] = useState(savedListText);
  const [pendingFormat, setPendingFormat] = useState<PlateFormat | null>(null);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "neutral" | "success">(
    "neutral",
  );
  const [savedPlayerNames, setSavedPlayerNames] = useState(
    match.convokedPlayerNames ?? [],
  );
  const [saving, setSaving] = useState(false);
  const parsed = useMemo(
    () => parseConvocationText(listText, playerOptions),
    [listText, playerOptions],
  );
  const rival = getMatchRival(match, teamName);
  const canExport = parsed.matched.length > 0;

  useEffect(() => {
    const playerNames = match.convokedPlayerNames ?? [];

    setSavedPlayerNames(playerNames);
    setListText(formatConvocationListText(playerNames));
  }, [match.convokedPlayerNames, match.id]);

  async function saveConvocationList({ silent = false } = {}) {
    setMessage("");
    setMessageTone("neutral");

    if (parsed.matched.length === 0) {
      setMessage("Cargá al menos un convocado identificado.");
      setMessageTone("error");
      return false;
    }

    const convokedPlayerNames = parsed.matched.map((player) => player.name);

    setSaving(true);

    try {
      const result = await updateFixtureMatchConvocation({
        convokedPlayerNames,
        dateTime: toDateTimeLocalValue(match),
        matchId: match.id,
      });

      if (!result.ok) {
        setMessage(result.message);
        setMessageTone("error");
        return false;
      }

      setSavedPlayerNames(convokedPlayerNames);
      setMessage(silent ? "" : result.message);
      setMessageTone("success");
      router.refresh();

      return true;
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "No se pudo guardar la convocatoria.",
      );
      setMessageTone("error");

      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleShare(format: PlateFormat) {
    const saved = await saveConvocationList({ silent: true });

    if (!saved) {
      return;
    }

    setPendingFormat(format);
    try {
      const { createConvocationBlob } =
        await import("@/lib/fixture-plates/convocation/render");
      const blob = await createConvocationBlob({
        coachName,
        format,
        match,
        players: parsed.matched,
        teamName,
        teamProfiles,
      });
      const formatLabel = format === "story" ? "story" : "publicacion";
      const fileName = `convocados-${formatLabel}-${slugify(rival)}.png`;
      const file = new File([blob], fileName, { type: "image/png" });

      const resultType = await sharePlate(file, {
        text: `Convocados: ${teamName} vs ${rival}`,
        title: "Convocados",
      });
      setMessage(
        resultType === "shared"
          ? "Convocados guardados y placa lista para compartir."
          : "Convocados guardados e imagen descargada.",
      );
      setMessageTone("success");
    } catch (error) {
      if (isShareAbort(error)) {
        return;
      }

      setMessage(error instanceof Error ? error.message : "No se pudo generar la placa.");
      setMessageTone("error");
    } finally {
      setPendingFormat(null);
    }
  }

  if (!match.isClubMatch || match.involvesBye) {
    return null;
  }

  return (
    <section className={cn("grid gap-2", className)}>
      <LoadingModal
        open={saving || Boolean(pendingFormat)}
        description={
          saving
            ? "Guardando convocados..."
            : pendingFormat === "post"
              ? "Preparando publicación..."
              : "Preparando story..."
        }
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full"
        onClick={() => setOpen((current) => !current)}
      >
        <ClipboardList />
        Convocar jugadores
      </Button>

      {open ? (
        <div className="border-border bg-background grid gap-3 rounded-md border p-3">
          <div className="grid gap-1">
            <p className="text-sm font-semibold">Lista de convocados</p>
            <p className="text-muted-foreground text-xs">
              Pegá la lista numerada. La app identifica jugadores activos por nombre y
              arma la placa con camiseta y posición.
            </p>
          </div>

          <textarea
            value={listText}
            onChange={(event) => setListText(event.target.value)}
            rows={7}
            placeholder={`Nizuc vs LNG 15 HS\n\n1. Ivo Unzaga\n2. Bautista Toledo\n3. Roman Cetrangolo`}
            className="border-input bg-background focus-visible:ring-ring min-h-36 rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
          />

          <div className="grid gap-2 sm:grid-cols-3">
            <ConvocationMetric label="Leídos" value={String(parsed.total)} />
            <ConvocationMetric
              label="Identificados"
              value={String(parsed.matched.length)}
            />
            <ConvocationMetric
              label="Sin matchear"
              value={String(parsed.missing.length)}
            />
          </div>

          {parsed.matched.length > 0 ? (
            <div className="grid gap-2">
              <p className="text-muted-foreground text-xs font-semibold uppercase">
                Orden para la placa
              </p>
              <div className="grid gap-2">
                {parsed.matched.map((player) => (
                  <div
                    key={player.id}
                    className="border-border bg-muted/40 grid grid-cols-[3.25rem_minmax(0,1fr)_3.5rem] items-center gap-2 rounded-md border px-2 py-2 text-sm"
                  >
                    <span className="bg-primary text-primary-foreground rounded-md px-2 py-1 text-center font-bold">
                      {player.jerseyNumber ? `#${player.jerseyNumber}` : "--"}
                    </span>
                    <span className="truncate font-medium">{player.name}</span>
                    <span className="text-primary rounded-md bg-white px-2 py-1 text-center text-xs font-bold">
                      {player.positionAbbreviation}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {savedPlayerNames.length > 0 ? (
            <p className="text-muted-foreground text-xs">
              Lista guardada: {savedPlayerNames.length} convocados.
            </p>
          ) : null}

          {parsed.missing.length > 0 ? (
            <div className="border-destructive/30 bg-destructive/10 text-destructive grid gap-2 rounded-md border p-3 text-sm">
              <p className="flex items-center gap-2 font-semibold">
                <TriangleAlert className="size-4" aria-hidden="true" />
                Revisar nombres
              </p>
              <p className="text-xs">
                No encontré en la base: {parsed.missing.join(", ")}.
              </p>
            </div>
          ) : null}

          <div className="grid gap-2 sm:grid-cols-3">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canExport || saving || Boolean(pendingFormat)}
              onClick={() => void saveConvocationList()}
            >
              <Save />
              Guardar lista
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={!canExport || saving || Boolean(pendingFormat)}
              onClick={() => void handleShare("story")}
            >
              <Share2 />
              Story
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canExport || saving || Boolean(pendingFormat)}
              onClick={() => void handleShare("post")}
            >
              <ImageDown />
              Publicación
            </Button>
          </div>

          {message ? (
            <p
              className={cn(
                "text-center text-xs font-medium",
                messageTone === "error"
                  ? "text-destructive"
                  : messageTone === "success"
                    ? "text-emerald-700"
                    : "text-muted-foreground",
              )}
            >
              {message}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function ConvocationMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-border bg-muted/30 rounded-md border p-2">
      <p className="text-muted-foreground text-xs font-medium">{label}</p>
      <p className="mt-1 flex items-center gap-1 text-lg font-semibold">
        <UsersRound className="text-primary size-4" aria-hidden="true" />
        {value}
      </p>
    </div>
  );
}
