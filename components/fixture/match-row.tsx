import {
  type LeagueFixtureMatch,
  type FixturePlayerOption,
  type LeagueStandingRow,
} from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import { formatRepeatedGoalLabels } from "@/lib/fixture-goals";
import { cn } from "@/lib/utils";
import {
  getCompetitionCardClass,
  CompetitionBadge,
} from "@/components/fixture/competition-badge";
import { Clock3, ExternalLink, ListChecks } from "lucide-react";
import { MatchTeamsCard } from "@/components/fixture/match-teams";
import { TeamName } from "@/components/fixture/team-name";
import { MatchScore } from "@/components/fixture/match-score";
import { StatusBadge } from "@/components/fixture/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { buildMatchRegistrationFormUrl } from "@/lib/match-registration-form";
import { FixtureMatchScheduleEditor } from "@/components/fixture/fixture-match-schedule-editor";
import { MatchConvocationButton } from "@/components/fixture/match-convocation-button";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { MatchResultShareButton } from "@/components/fixture/match-result-share-button";
import { NextMatchShareButton } from "@/components/fixture/next-match-share-button";
import { MatchMediaUploadButton } from "@/components/fixture/match-media-upload-button";

export function FullMatchRow({
  canManage,
  canRegisterPlayers,
  canShareAlternateResultFormats,
  canUploadMedia,
  coachName,
  match,
  matches,
  playerOptions,
  standings,
  teamProfiles,
}: {
  canManage: boolean;
  canRegisterPlayers: boolean;
  canShareAlternateResultFormats: boolean;
  canUploadMedia: boolean;
  coachName: string;
  match: LeagueFixtureMatch;
  matches: LeagueFixtureMatch[];
  playerOptions: FixturePlayerOption[];
  standings: LeagueStandingRow[];
  teamProfiles: TeamProfile[];
}) {
  const canEditSchedule = canManage && match.isClubMatch;
  const goalLabels = formatRepeatedGoalLabels(match.goals);

  return (
    <div
      className={cn(
        "grid min-w-0 gap-3 overflow-hidden border-b px-3 py-3 last:border-b-0 sm:px-4 md:grid-cols-[5rem_minmax(0,1fr)_auto] md:items-center",
        match.isClubMatch
          ? getCompetitionCardClass(match.competitionKind)
          : "border-border bg-card",
      )}
    >
      <div className="text-muted-foreground flex min-w-0 items-center gap-2 text-sm">
        <Clock3 className="size-4" />
        {match.time || "-"}
      </div>

      <MatchTeamsCard match={match} teamProfiles={teamProfiles} />

      <div className="hidden grid-cols-[minmax(0,1fr)_7.5rem_minmax(0,1fr)] items-center gap-2 md:grid">
        <TeamName name={match.localTeam} align="right" teamProfiles={teamProfiles} />
        <MatchScore match={match} />
        <TeamName name={match.visitorTeam} teamProfiles={teamProfiles} />
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2 md:justify-end">
        <CompetitionBadge
          kind={match.competitionKind}
          competitionName={match.competitionName}
          categoryName={match.categoryName}
        />
        <StatusBadge status={match.status} />
        {match.scheduleOverrideUpdatedAt ? (
          <Badge variant="outline">Editado</Badge>
        ) : null}
        {match.resultOverrideUpdatedAt ? (
          <Badge variant="secondary">Datos LNG</Badge>
        ) : null}
        {match.detailUrl ? (
          <Button asChild size="sm" variant="outline">
            <a href={match.detailUrl} rel="noreferrer" target="_blank">
              <ExternalLink />
              Detalle
            </a>
          </Button>
        ) : null}
        {canRegisterPlayers && match.isClubMatch ? (
          <Button asChild size="sm" variant="secondary">
            <Link href={buildMatchRegistrationFormUrl(match)}>
              <ListChecks />
              Cargar jugadores
            </Link>
          </Button>
        ) : null}
      </div>

      {canEditSchedule ? (
        <div className="md:col-span-3">
          <FixtureMatchScheduleEditor match={match} playerOptions={playerOptions} />
        </div>
      ) : null}

      {canManage && match.isClubMatch && match.status !== "played" ? (
        <div className="md:col-span-3">
          <MatchConvocationButton
            coachName={coachName}
            match={match}
            playerOptions={playerOptions}
            teamName={APP_TEAM_NAME}
            teamProfiles={teamProfiles}
          />
        </div>
      ) : null}

      {goalLabels.length > 0 || match.cards.length > 0 ? (
        <div className="text-muted-foreground grid gap-1 text-xs md:col-span-3">
          {goalLabels.length > 0 ? <p>Goles: {goalLabels.join(" · ")}</p> : null}
          {match.cards.length > 0 ? <p>Tarjetas: {match.cards.join(", ")}</p> : null}
        </div>
      ) : null}

      {match.isClubMatch && match.status === "played" ? (
        <div className="md:col-span-3">
          <MatchResultShareButton
            match={match}
            showAdminFormats={canShareAlternateResultFormats}
            teamName={APP_TEAM_NAME}
            teamProfiles={teamProfiles}
          />
        </div>
      ) : null}

      {match.isClubMatch && match.status === "pending" ? (
        <div className="md:col-span-3">
          <NextMatchShareButton
            match={match}
            matches={matches}
            standings={standings}
            teamName={APP_TEAM_NAME}
            teamProfiles={teamProfiles}
          />
        </div>
      ) : null}

      {canUploadMedia && match.isClubMatch ? (
        <div className="md:col-span-3">
          <MatchMediaUploadButton
            matchDate={match.roundDate}
            matchId={match.id}
            rival={getMatchRival(match)}
          />
        </div>
      ) : null}
    </div>
  );
}

function getMatchRival(match: LeagueFixtureMatch) {
  return match.localTeam === APP_TEAM_NAME ? match.visitorTeam : match.localTeam;
}
