import { Shield } from "lucide-react";
import { DEFAULT_TEAM_CREST_FIT, normalizeTeamCrestFit } from "@/lib/team-profiles";
import type { TeamCrestFit } from "@/types/teams";

export function TeamCrestPreview({
  className,
  crestDataUrl,
  fit = DEFAULT_TEAM_CREST_FIT,
  name,
}: {
  className?: string;
  crestDataUrl?: string;
  fit?: TeamCrestFit;
  name?: string;
}) {
  const normalizedFit = normalizeTeamCrestFit(fit);

  return (
    <div
      className={[
        "bg-muted grid size-20 shrink-0 place-items-center overflow-hidden rounded-full border",
        className ?? "",
      ].join(" ")}
    >
      {crestDataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt={`Escudo de ${name || "equipo"}`}
          className="size-[92%] object-contain"
          src={crestDataUrl}
          style={{
            transform: `translate(${normalizedFit.offsetX}%, ${normalizedFit.offsetY}%) scale(${normalizedFit.zoom})`,
            transformOrigin: "center",
          }}
        />
      ) : (
        <Shield className="text-muted-foreground size-8" aria-hidden="true" />
      )}
    </div>
  );
}
