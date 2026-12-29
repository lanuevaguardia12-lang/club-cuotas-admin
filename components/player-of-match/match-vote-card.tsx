import { ArrowRight, Clock3 } from "lucide-react";
import { useState } from "react";
import { TeamAvatar } from "@/components/fixture/team-name";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { Button } from "@/components/ui/button";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import type { TeamProfile } from "@/types/teams";
import { getVoteablePlayers } from "@/lib/player-of-match/eligible-players";
import { formatDateTime } from "@/lib/player-of-match/format-match";
import { clubScore, shortMatchDate } from "@/lib/player-of-match/match-summary";
import { PlayerVoteForm } from "./player-vote-form";
import { ResultsPodium } from "./results-podium";
import styles from "./mvp.module.css";

export function MatchVoteCard({
  match,
  canManage,
  canVote,
  currentPlayerName,
  teamProfiles,
  voteMode,
}: {
  canManage: boolean;
  canVote: boolean;
  currentPlayerName?: string;
  match: PlayerOfMatchMatch;
  teamProfiles: TeamProfile[];
  voteMode: "coach" | "fan" | "player";
}) {
  const [voting, setVoting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [results, setResults] = useState(false);
  const players = getVoteablePlayers(match.players, currentPlayerName);
  const eligible = canVote && match.votingStatus === "open" && !match.userVote;
  const status = match.userVote || saved ? "Voto registrado" : "Votación abierta";
  return (
    <article className={styles.match}>
      <div className={styles.top}>
        <strong>{status}</strong>
        <span>
          {shortMatchDate(match.date)} · {match.sourceLabel}
        </span>
      </div>
      <div className={styles.teams}>
        <TeamAvatar teamName={APP_TEAM_NAME} teamProfiles={teamProfiles} />
        <b>{clubScore(match.resultLabel) || "vs."}</b>
        <TeamAvatar teamName={match.rival} teamProfiles={teamProfiles} />
        <h2>{match.rival}</h2>
      </div>
      <div className={styles.deadline}>
        <span>
          <Clock3 size={14} />
          Cierra {formatDateTime(match.votingEndsAt)}
        </span>
        {eligible && players.length >= 2 && (
          <Button
            type="button"
            size="sm"
            aria-expanded={voting}
            onClick={() => setVoting(!voting)}
          >
            {voting ? (
              "Cerrar"
            ) : saved ? (
              "Ver mi voto"
            ) : (
              <>
                Votar MVP <ArrowRight />
              </>
            )}
          </Button>
        )}
      </div>
      {eligible && players.length < 2 && (
        <p className="text-muted-foreground text-xs">
          Necesitás dos compañeros disponibles para votar.
        </p>
      )}
      {eligible && players.length >= 2 && (
        <div hidden={!voting}>
          <PlayerVoteForm
            match={match}
            players={players}
            voteMode={voteMode}
            onSaved={() => setSaved(true)}
          />
        </div>
      )}
      <button
        className={styles.link}
        type="button"
        aria-expanded={results}
        onClick={() => setResults(!results)}
      >
        {results ? "Ocultar resultados" : "Ver resultados"} · {match.totalVoters} votantes
      </button>
      {results && (
        <ResultsPodium
          match={match}
          teamProfiles={teamProfiles}
          canManage={canManage}
          expanded
        />
      )}
    </article>
  );
}
