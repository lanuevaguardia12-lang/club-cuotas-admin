import { SectionHeader } from "@/components/layout/section-header";
import { MonthMetrics } from "@/components/dashboard/month-metrics";
import { redirect } from "next/navigation";

import { DashboardPeriodSelector } from "@/components/dashboard/dashboard-period-selector";
import { HomeSummary } from "@/components/dashboard/home-summary";

import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getCurrentCoachName } from "@/lib/coach-users";
import {
  applyLeagueFixtureScheduleOverrides,
  getLeagueFixtureData,
  getLeagueClubMatchesForYear,
} from "@/lib/league-fixture";
import { buildMatchRegistrationStatusByMatchKey } from "@/lib/match-registration-form";
import { findPlayerProfileForUser } from "@/lib/player-profile";
import { getDataService } from "@/services/data-service";
import type {
  FixturePlayerOption,
  LeagueFixtureData,
  LeagueFixtureMatch,
} from "@/types/fixture";

export const dynamic = "force-dynamic";

interface DashboardPageProps {
  searchParams: Promise<{
    period?: string;
  }>;
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const period = /^\d{4}-\d{2}$/.test(params.period ?? "") ? params.period : undefined;
  const dataService = getDataService();
  const fixturePromise = getFixtureDataWithOverrides();

  if (!hasPermission(user, "dashboard:read")) {
    redirect("/account");
  }

  if (user.role === "player" || user.role === "fan" || user.role === "coach") {
    const canRegisterPlayers = user.role === "coach";
    const [fixture, playerProfile, playerOfMatchData, teamsData, settingsData] =
      await Promise.all([
        fixturePromise,
        user.role === "player" ? findPlayerProfileForUser(user) : null,
        canRegisterPlayers
          ? dataService.getPlayerOfMatchData(user.id, user.playerId).catch(() => null)
          : null,
        dataService.getTeamsData().catch(() => ({ teams: [] })),
        dataService.getAppSettings(),
      ]);
    const isFan = user.role === "fan";

    const teamStatsMatches = await getTeamStatsMatches(fixture);
    const registrationStatusByMatchKey = playerOfMatchData
      ? buildMatchRegistrationStatusByMatchKey(playerOfMatchData.matches)
      : {};

    return (
      <main className="grid min-w-0 gap-4">
        <SectionHeader eyebrow="La Nueva Guardia" title={`Hola, ${user.name}`} />

        <HomeSummary
          canRegisterPlayers={canRegisterPlayers}
          canUploadMedia={isFan}
          fixture={fixture}
          paymentAlias={settingsData.settings.paymentAlias}
          playerProfile={playerProfile}
          registrationStatusByMatchKey={registrationStatusByMatchKey}
          teamProfiles={teamsData.teams}
          teamStatsMatches={teamStatsMatches}
        />
      </main>
    );
  }

  const [dashboard, fixture, playerOptions, coachName, teamsData] = await Promise.all([
    dataService.getDashboardData(period),
    fixturePromise,
    getFixturePlayerOptions(dataService),
    getCurrentCoachName(dataService),
    dataService.getTeamsData().catch(() => ({ teams: [] })),
  ]);
  const teamStatsMatches = await getTeamStatsMatches(fixture);

  return (
    <main className="grid min-w-0 gap-4">
      <SectionHeader
        eyebrow="La Nueva Guardia"
        title="Home"
        description="Actividad del club e indicadores del mes."
      >
        <DashboardPeriodSelector period={dashboard.period} />
      </SectionHeader>

      <HomeSummary
        canManageConvocations={user.role === "admin"}
        canShareAlternateResultFormats={user.role === "admin"}
        coachName={coachName}
        fixture={fixture}
        playerOptions={playerOptions}
        teamProfiles={teamsData.teams}
        teamStatsMatches={teamStatsMatches}
      />

      <MonthMetrics dashboard={dashboard} />
      {dashboard.source.status === "error" ? (
        <section className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
          {dashboard.source.message}
        </section>
      ) : null}
    </main>
  );
}

async function getFixtureDataWithOverrides() {
  const [fixture, overrides] = await Promise.all([
    getLeagueFixtureData(),
    getDataService()
      .getFixtureMatchScheduleOverrides()
      .catch(() => []),
  ]);

  return applyLeagueFixtureScheduleOverrides(fixture, overrides);
}

async function getFixturePlayerOptions(
  dataService: ReturnType<typeof getDataService>,
): Promise<FixturePlayerOption[]> {
  return (await dataService.getPlayersData().catch(() => ({ players: [] }))).players
    .filter((player) => player.status === "active")
    .map((player) => ({
      id: player.id,
      jerseyNumber: player.jerseyNumber,
      name: player.name,
      position: player.position,
      secondPosition: player.secondPosition,
    }));
}

async function getTeamStatsMatches(fixture: LeagueFixtureData) {
  const currentYearMatches =
    fixture.allClubMatches.length > 0 ? fixture.allClubMatches : fixture.clubMatches;
  const otherYears = fixture.availableYears.filter(
    (year) => year !== fixture.selectedYear,
  );
  const otherYearMatches = await Promise.all(
    otherYears.map((year) =>
      getLeagueClubMatchesForYear(year, fixture.tournaments).catch(
        () => [] as LeagueFixtureMatch[],
      ),
    ),
  );

  return dedupeFixtureMatches([...currentYearMatches, ...otherYearMatches.flat()]);
}

function dedupeFixtureMatches(matches: LeagueFixtureMatch[]) {
  const seen = new Set<string>();
  const uniqueMatches: LeagueFixtureMatch[] = [];

  for (const match of matches) {
    const key = [
      match.id,
      match.dateIso ?? match.roundDate,
      match.localTeam,
      match.visitorTeam,
    ].join("|");

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    uniqueMatches.push(match);
  }

  return uniqueMatches;
}
