import { CalendarDays, Clock3 } from "lucide-react";
import type { LeagueFixtureMatch, LeagueStandingRow } from "@/types/fixture";
import type { TeamProfile } from "@/types/teams";
import { getTeamPositionLabel } from "@/lib/fixture/position";
import { getTeamDisplayName } from "@/lib/team-profiles";
import { getCompetitionStageLabel } from "@/lib/league-competition-label";
import { TeamAvatar } from "./team-name";
import styles from "./match-card.module.css";

interface ScoreboardProps {
  match: LeagueFixtureMatch;
  rows: LeagueStandingRow[];
  teamProfiles: TeamProfile[];
}

const competitionLabels = { league: "Liga", friendly: "Amistoso", cup: "Copa" };
const statuses = {
  pending: "Pendiente",
  played: "Finalizado",
  "without-result": "Sin resultado",
};

export function Scoreboard({ match, rows, teamProfiles }: ScoreboardProps) {
  const played = match.status === "played";
  const stage =
    getCompetitionStageLabel(match.competitionName, match.categoryName) ??
    competitionLabels[match.competitionKind];

  function side(name: string, label: string) {
    const position =
      match.competitionKind === "league" ? getTeamPositionLabel(rows, name) : undefined;
    return (
      <div className={styles.side}>
        <TeamAvatar
          teamName={name}
          teamProfiles={teamProfiles}
          className={styles.crest}
        />
        <strong title={name}>{getTeamDisplayName(teamProfiles, name)}</strong>
        <span>{[label, position].filter(Boolean).join(" · ")}</span>
      </div>
    );
  }

  return (
    <>
      <div className={styles.board}>
        {side(match.localTeam, "Local")}
        <div className={styles.score}>
          <span>{stage}</span>
          <strong>
            {played
              ? [match.localScore ?? "—", match.visitorScore ?? "—"].join(" – ")
              : match.status === "pending"
                ? "VS"
                : "S/R"}
          </strong>
          {played &&
            (match.localPenaltyScore != null || match.visitorPenaltyScore != null) && (
              <span>
                Pen. {match.localPenaltyScore ?? "—"} – {match.visitorPenaltyScore ?? "—"}
              </span>
            )}
          <span>{statuses[match.status]}</span>
        </div>
        {side(match.visitorTeam, "Visita")}
      </div>
      <div className={styles.date}>
        <span>
          <CalendarDays aria-hidden />
          {match.roundDate || match.dateIso || "Fecha a confirmar"}
        </span>
        {(match.time || !played) && (
          <span>
            <Clock3 aria-hidden />
            {match.time || "Hora a confirmar"}
          </span>
        )}
      </div>
    </>
  );
}
