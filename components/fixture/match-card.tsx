import type { ReactNode } from "react";
import type { LeagueFixtureMatch, LeagueStandingRow } from "@/types/fixture";
import type { TeamProfile } from "@/types/teams";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { SportsPanel } from "@/components/sports/panel";
import { Scoreboard } from "./scoreboard";
import { TeamRecentForm } from "./recent-form";
import { MatchGoalsList } from "./match-goals";
import { MatchResultShareButton } from "./match-result-share-button";
import { NextMatchShareButton } from "./next-match-share-button";
import styles from "./match-card.module.css";

interface MatchCardProps {
  kind: "next" | "last";
  match?: LeagueFixtureMatch;
  matches: LeagueFixtureMatch[];
  rows: LeagueStandingRow[];
  teamProfiles: TeamProfile[];
  canShareAlternateResultFormats?: boolean;
  children?: ReactNode;
  tournament?: string;
}

/** El resumen del fixture y el inicio comparten el marcador. La pantalla aporta sus acciones según el rol. */
export function MatchCard({
  kind,
  match,
  matches,
  rows,
  teamProfiles,
  canShareAlternateResultFormats = false,
  children,
  tournament,
}: MatchCardProps) {
  const upcoming = kind === "next";
  const title = upcoming ? "Próximo partido" : "Último partido";
  if (!match)
    return (
      <SportsPanel title={title} subtitle={tournament}>
        <p className="text-muted-foreground text-sm">
          {upcoming
            ? "Todavía no hay un próximo partido publicado."
            : "Todavía no hay resultados publicados."}
        </p>
      </SportsPanel>
    );

  return (
    <SportsPanel
      stadium
      title={title}
      action={<span className={styles.round}>{match.round}</span>}
      subtitle={[match.competitionName, match.categoryName].filter(Boolean).join(" · ")}
      feature={<Scoreboard match={match} rows={rows} teamProfiles={teamProfiles} />}
    >
      {upcoming && (
        <div className={styles.form}>
          {[match.localTeam, match.visitorTeam].map((teamName) => (
            <TeamRecentForm
              key={teamName}
              beforeMatch={match}
              matches={matches}
              teamName={teamName}
              teamProfiles={teamProfiles}
            />
          ))}
        </div>
      )}
      <MatchGoalsList match={match} />
      <div className="mt-auto grid min-w-0 gap-2">
        {upcoming ? (
          <NextMatchShareButton
            match={match}
            matches={matches}
            standings={rows}
            teamName={APP_TEAM_NAME}
            teamProfiles={teamProfiles}
          />
        ) : (
          <MatchResultShareButton
            match={match}
            showAdminFormats={canShareAlternateResultFormats}
            teamName={APP_TEAM_NAME}
            teamProfiles={teamProfiles}
          />
        )}
        {children}
      </div>
    </SportsPanel>
  );
}
