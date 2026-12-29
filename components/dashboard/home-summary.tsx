import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { TeamStatsCard } from "@/components/dashboard/team-stats-card";
import { HomeStandings } from "./home-standings";
import { MatchRegistrationAction } from "./match-registration-action";
import { MatchCard } from "@/components/fixture/match-card";
import { MatchConvocationButton } from "@/components/fixture/match-convocation-button";
import { MatchMediaUploadButton } from "@/components/fixture/match-media-upload-button";
import { Button } from "@/components/ui/button";
import { HomeFeeCard } from "./home-fee-card";
import {
  MyFeePullToRefresh,
  MyFeeRefreshProvider,
} from "@/components/players/my-fee-refresh";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { getMatchRival } from "@/lib/fixture-plates/next/rival";
import type { MatchRegistrationStatus } from "@/lib/match-registration-form";

import type { PlayerProfile } from "@/types/dashboard";
import type {
  FixturePlayerOption,
  LeagueFixtureData,
  LeagueFixtureMatch,
} from "@/types/fixture";
import type { TeamProfile } from "@/types/teams";

interface HomeSummaryProps {
  canManageConvocations?: boolean;
  canRegisterPlayers?: boolean;
  canShareAlternateResultFormats?: boolean;
  canUploadMedia?: boolean;
  coachName?: string;
  fixture: LeagueFixtureData;
  paymentAlias?: string;
  playerProfile?: PlayerProfile | null;
  playerOptions?: FixturePlayerOption[];
  registrationStatusByMatchKey?: Record<string, MatchRegistrationStatus>;
  teamProfiles?: TeamProfile[];
  teamStatsMatches?: LeagueFixtureMatch[];
}

export function HomeSummary({
  canManageConvocations = false,
  canRegisterPlayers = false,
  canShareAlternateResultFormats = false,
  canUploadMedia = false,
  coachName = "",
  fixture,
  paymentAlias = "",
  playerProfile,
  playerOptions = [],
  registrationStatusByMatchKey = {},
  teamProfiles = [],
  teamStatsMatches,
}: HomeSummaryProps) {
  const matches = fixture.allCompetitionMatches.length
    ? fixture.allCompetitionMatches
    : fixture.matches;
  const content = (
    <section className="grid min-w-0 gap-4">
      {playerProfile && <MyFeePullToRefresh />}
      {fixture.source.status === "error" && (
        <p
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
        >
          {fixture.source.message}
        </p>
      )}
      {playerProfile && <HomeFeeCard profile={playerProfile} alias={paymentAlias} />}
      <div className="grid min-w-0 gap-4 lg:grid-cols-3">
        {(["next", "last"] as const).map((kind) => {
          const match = kind === "next" ? fixture.nextMatches[0] : fixture.lastMatches[0];
          return (
            <MatchCard
              key={kind}
              kind={kind}
              match={match}
              matches={matches}
              rows={fixture.standings}
              teamProfiles={teamProfiles}
              canShareAlternateResultFormats={canShareAlternateResultFormats}
              tournament={[fixture.selectedTournamentName, fixture.selectedCategoryName]
                .filter(Boolean)
                .join(" · ")}
            >
              {match && (
                <>
                  {kind === "next" && canManageConvocations && (
                    <MatchConvocationButton
                      coachName={coachName}
                      match={match}
                      playerOptions={playerOptions}
                      teamName={APP_TEAM_NAME}
                      teamProfiles={teamProfiles}
                    />
                  )}
                  <MatchRegistrationAction
                    canRegisterPlayers={canRegisterPlayers}
                    match={match}
                    registrationStatusByMatchKey={registrationStatusByMatchKey}
                  />
                  {canUploadMedia && (
                    <MatchMediaUploadButton
                      matchDate={match.roundDate}
                      matchId={match.id}
                      rival={getMatchRival(match, APP_TEAM_NAME)}
                    />
                  )}
                  <Button asChild size="sm" variant="outline">
                    <Link href="/fixture">
                      <CalendarDays />
                      Ver fixture
                    </Link>
                  </Button>
                </>
              )}
            </MatchCard>
          );
        })}
        <HomeStandings fixture={fixture} teamProfiles={teamProfiles} />
      </div>
      <TeamStatsCard
        matches={
          teamStatsMatches ??
          (fixture.allClubMatches.length > 0
            ? fixture.allClubMatches
            : fixture.clubMatches)
        }
        selectedCompetitionKey={fixture.selectedCompetitionKey}
        selectedYear={fixture.selectedYear}
        teamName={APP_TEAM_NAME}
      />
    </section>
  );
  return playerProfile ? <MyFeeRefreshProvider>{content}</MyFeeRefreshProvider> : content;
}
