import { ChevronRight } from "lucide-react";
import { useState } from "react";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import type { TeamProfile } from "@/types/teams";
import { shortMatchDate, clubScore } from "@/lib/player-of-match/match-summary";
import { getOrderedPodium } from "@/lib/player-of-match/podium";
import { PlayerAvatar } from "./player-avatar";
import { ResultsPodium } from "./results-podium";
import styles from "./mvp.module.css";

export function MatchHistoryRow({
  match,
  teamProfiles,
  canManage,
}: {
  match: PlayerOfMatchMatch;
  teamProfiles: TeamProfile[];
  canManage: boolean;
}) {
  const [expanded, toggle] = useState(false);
  const [winner] = getOrderedPodium(match.results);
  const [day, ...month] = shortMatchDate(match.date).split(" ");
  const score = clubScore(match.resultLabel);
  return (
    <div className={styles.row}>
      <button
        type="button"
        className={styles.summary}
        aria-expanded={expanded}
        onClick={() => toggle(!expanded)}
      >
        <span className={styles.date}>
          <b>{day}</b>
          {month.join(" ")}
        </span>
        <span className="min-w-0 flex-1">
          <strong className="block truncate">{match.rival}</strong>
          <span className="text-muted-foreground block truncate text-xs">
            {score && score + " · "}
            {winner ? "MVP " + winner.playerName : "Sin votos"}
          </span>
        </span>
        {winner && (
          <PlayerAvatar
            name={winner.playerName}
            photoDataUrl={winner.photoDataUrl}
            className="size-9 bg-sky-100 text-blue-950 shadow-none"
          />
        )}
        <ChevronRight size={16} className={expanded ? "rotate-90" : ""} />
      </button>
      {expanded && (
        <ResultsPodium match={match} teamProfiles={teamProfiles} canManage={canManage} />
      )}
    </div>
  );
}
