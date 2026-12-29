import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import type { TeamProfile } from "@/types/teams";
import { shortMatchDate } from "@/lib/player-of-match/match-summary";
import { hasPodium } from "@/lib/player-of-match/podium";
import { MatchVoteCard } from "./match-vote-card";
import { ResultsPodium } from "./results-podium";
import { MatchHistoryRow } from "./match-history-row";
import styles from "./mvp.module.css";

export function MvpTab({
  currentMatches,
  historyMatches,
  ...props
}: {
  canManage: boolean;
  canVote: boolean;
  currentPlayerName?: string;
  currentMatches: PlayerOfMatchMatch[];
  historyMatches: PlayerOfMatchMatch[];
  teamProfiles: TeamProfile[];
  voteMode: "coach" | "fan" | "player";
}) {
  const latest = historyMatches.find(
    (match) => match.votingStatus === "closed" && hasPodium(match),
  );
  const history = historyMatches.filter((match) => match !== latest);
  return (
    <section className={styles.layout}>
      <div className={styles.current}>
        {currentMatches.length ? (
          currentMatches.map((match) => (
            <MatchVoteCard key={match.id} match={match} {...props} />
          ))
        ) : (
          <p className="text-muted-foreground text-sm">No hay votaciones abiertas.</p>
        )}
      </div>
      {latest && (
        <section className={styles.latest}>
          <div className={styles.heading}>
            <h2>Último podio</h2>
            <span>
              {shortMatchDate(latest.date)} · vs. {latest.rival}
            </span>
          </div>
          <ResultsPodium
            key={latest.id}
            match={latest}
            teamProfiles={props.teamProfiles}
            canManage={props.canManage}
          />
        </section>
      )}
      {history.length > 0 && (
        <section className={styles.history}>
          <div className={styles.heading}>
            <h2>Historial</h2>
          </div>
          <div className={styles.rows}>
            {history.map((match) => (
              <MatchHistoryRow
                key={match.id}
                match={match}
                canManage={props.canManage}
                teamProfiles={props.teamProfiles}
              />
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
