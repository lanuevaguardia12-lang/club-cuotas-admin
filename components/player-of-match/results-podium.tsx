import { Crown, Medal, Trophy } from "lucide-react";
import { type CSSProperties } from "react";
import { MvpStoryShareButton } from "@/components/player-of-match/mvp-story-share-button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  type PlayerOfMatchMatch,
  type PlayerOfMatchResult,
} from "@/types/player-of-match";
import { type TeamProfile } from "@/types/teams";
import { PlayerAvatar } from "@/components/player-of-match/player-avatar";
import { formatResultScore } from "@/lib/player-of-match/format-match";

export function ResultsPodium({
  match,
  teamProfiles,
}: {
  match: PlayerOfMatchMatch;
  teamProfiles: TeamProfile[];
}) {
  const podium = match.results.slice(0, 3);
  const totalPoints = match.results.reduce((total, result) => total + result.points, 0);

  return (
    <div className="club-animate-fade-up border-border bg-card overflow-hidden rounded-lg border shadow-sm">
      <div className="bg-primary text-primary-foreground relative grid gap-3 p-3 sm:gap-4 sm:p-5">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(0,148,220,0.95),rgba(1,47,119,0.9)_55%,rgba(244,206,15,0.18))]" />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.65rem] font-semibold tracking-wide text-[#f4ce0f] uppercase sm:text-xs">
              Podio actual
            </p>
            <h3 className="mt-1 flex items-center gap-2 text-base font-bold sm:text-lg">
              <Trophy className="size-5 text-[#f4ce0f]" />
              MVP vs {match.rival}
            </h3>
          </div>
          <Badge className="shrink-0 border-white/20 bg-white/10 text-white">
            {totalPoints} {totalPoints === 1 ? "punto" : "puntos"}
          </Badge>
        </div>

        <div className="relative z-10 grid grid-cols-3 items-end gap-2 sm:gap-3">
          <PodiumSpot result={podium[1]} place={2} heightClass="h-44 sm:h-56" />
          <PodiumSpot result={podium[0]} place={1} heightClass="h-48 sm:h-60" featured />
          <PodiumSpot result={podium[2]} place={3} heightClass="h-44 sm:h-56" />
        </div>

        {match.results.length === 0 || match.totalVotes === 0 ? (
          <p className="relative z-10 rounded-md border border-white/15 bg-white/10 p-2 text-xs text-white/80 sm:p-3 sm:text-sm">
            Todavía no hay votos cargados para este partido.
          </p>
        ) : (
          <div className="relative z-10 grid gap-3">
            <MvpStoryShareButton match={match} teamProfiles={teamProfiles} />
            <div className="hidden gap-2 rounded-md border border-white/15 bg-white/10 p-3 sm:grid">
              {match.results.slice(0, 6).map((result, index) => (
                <div
                  key={result.playerName}
                  style={
                    {
                      "--club-list-delay": `${Math.min(index, 6) * 45}ms`,
                    } as CSSProperties
                  }
                  className="club-animate-list-in flex items-center justify-between gap-3 text-sm"
                >
                  <span className="truncate">
                    #{result.rank} {result.playerName}
                  </span>
                  <span className="font-semibold text-[#f4ce0f]">
                    {formatResultScore(result)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PodiumSpot({
  featured = false,
  heightClass,
  place,
  result,
}: {
  featured?: boolean;
  heightClass: string;
  place: 1 | 2 | 3;
  result?: PlayerOfMatchResult;
}) {
  const colors = {
    1: "border-[#f4ce0f]/60 bg-[#f4ce0f] text-[#012f77] shadow-[0_14px_30px_rgba(244,206,15,0.24)]",
    2: "border-white/70 bg-white/90 text-[#012f77]",
    3: "border-[#c10202]/50 bg-[#c10202] text-white",
  };
  const delays = {
    1: "90ms",
    2: "0ms",
    3: "150ms",
  };

  return (
    <div
      style={{ "--club-rise-delay": delays[place] } as CSSProperties}
      className={cn(
        "club-animate-podium-rise flex min-w-0 flex-col items-center justify-between rounded-md border p-2 text-center shadow-lg sm:p-3",
        heightClass,
        colors[place],
        featured && "ring-2 ring-white/80",
      )}
    >
      <div>
        {place === 1 ? (
          <Crown className="club-animate-pop-in mx-auto mb-0.5 size-5 sm:mb-1 sm:size-6" />
        ) : (
          <Medal className="club-animate-pop-in mx-auto mb-0.5 size-4 sm:mb-1 sm:size-5" />
        )}
        <p className="text-[0.65rem] font-bold uppercase sm:text-xs">Puesto {place}</p>
      </div>
      <PlayerAvatar
        className="size-14 border-[3px] sm:size-20 sm:border-4"
        fit="cover"
        name={result?.playerName ?? "-"}
        photoDataUrl={result?.photoDataUrl}
      />
      <div className="min-w-0">
        <p className="line-clamp-2 min-h-8 text-xs leading-tight font-bold sm:min-h-10 sm:text-sm">
          {result?.playerName ?? "Sin votos"}
        </p>
        <p className="mt-1 text-[0.65rem] font-semibold opacity-80 sm:text-xs">
          {result ? formatResultScore(result) : "-"}
        </p>
      </div>
    </div>
  );
}
