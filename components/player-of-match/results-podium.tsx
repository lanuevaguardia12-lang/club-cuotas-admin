import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import type { TeamProfile } from "@/types/teams";
import { hasPodium } from "@/lib/player-of-match/podium";
import { formatResultScore } from "@/lib/player-of-match/format-match";
import { MatchDetails } from "./match-details";
import { PodiumStage } from "./podium-stage";
import { MvpStoryShareButton } from "./mvp-story-share-button";
import styles from "./mvp.module.css";

export function ResultsPodium({
  match,
  teamProfiles,
  canManage,
  expanded = false,
}: {
  match: PlayerOfMatchMatch;
  teamProfiles: TeamProfile[];
  canManage: boolean;
  expanded?: boolean;
}) {
  const [full, setFull] = useState(expanded);
  const ready = hasPodium(match);
  return (
    <div className={styles.podium}>
      {ready ? (
        <>
          <PodiumStage results={match.results} />
          <div className={styles.actions}>
            <button type="button" aria-expanded={full} onClick={() => setFull(!full)}>
              {full ? "Ver menos" : "Ver todos"}
              <ChevronDown size={16} className={full ? "rotate-180" : ""} />
            </button>
            <MvpStoryShareButton
              match={match}
              teamProfiles={teamProfiles}
              canManage={canManage}
            />
          </div>
        </>
      ) : (
        <p className="p-4 text-sm">Todavía no hay votos para este partido.</p>
      )}
      {(!ready || full) && (
        <div className="bg-card text-card-foreground grid gap-3 p-4">
          <MatchDetails match={match} canManage={canManage} />
          {ready && (
            <ol className="divide-border divide-y text-xs">
              {match.results.map((r) => (
                <li key={r.rank} className="flex items-center justify-between gap-2 py-2">
                  <strong>
                    {r.rank}º {r.playerName}
                  </strong>
                  <span className="text-right">{formatResultScore(r)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
