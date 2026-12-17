import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { FixtureContent } from "@/components/fixture/fixture-content";
import { FixtureFilters } from "@/components/fixture/fixture-filters";
import { EmptySection } from "@/components/layout/empty-section";
import { hasPermission } from "@/lib/auth/roles";
import { LOGIN_PATH } from "@/lib/auth/constants";
import { getCurrentUser } from "@/lib/auth/session";
import { getCurrentCoachName } from "@/lib/coach-users";
import {
  applyLeagueFixtureScheduleOverrides,
  getLeagueFixtureData,
} from "@/lib/league-fixture";
import { getDataService } from "@/services/data-service";

export const dynamic = "force-dynamic";

interface FixturePageProps {
  searchParams: Promise<{
    competition?: string;
    torneo?: string;
    campeonato?: string;
    round?: string | string[];
    team?: string | string[];
    tab?: string;
    year?: string;
  }>;
}

export default async function FixturePage({ searchParams }: FixturePageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect(LOGIN_PATH);
  }

  if (!hasPermission(user, "fixture:read")) {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Fixture"
        description="Tu rol no tiene permisos para ver fixtures y tablas de la liga."
      />
    );
  }

  const params = await searchParams;
  const rawData = await getLeagueFixtureData({
    competition: params.competition,
    tournamentId: params.torneo,
    categoryId: params.campeonato,
    year: params.year,
  });
  const dataService = getDataService();
  const [fixtureScheduleOverrides, teamsData] = await Promise.all([
    dataService.getFixtureMatchScheduleOverrides().catch(() => []),
    dataService.getTeamsData().catch(() => ({ teams: [] })),
  ]);
  const data = applyLeagueFixtureScheduleOverrides(rawData, fixtureScheduleOverrides);
  const canManageFixture = user.role === "admin";
  const canRegisterPlayers = user.role === "coach";
  const canUploadMedia = user.role === "fan";
  const playerOptions = canManageFixture
    ? (await dataService.getPlayersData().catch(() => ({ players: [] }))).players
        .filter((player) => player.status === "active")
        .map((player) => ({
          id: player.id,
          jerseyNumber: player.jerseyNumber,
          name: player.name,
          position: player.position,
          secondPosition: player.secondPosition,
        }))
    : [];
  const coachName = canManageFixture ? await getCurrentCoachName(dataService) : "";

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Liga Country Sur"
        title="Fixture"
        status={data.source.status}
        description="Partidos del equipo y tabla de posiciones del torneo."
      >
        <FixtureFilters
          activeTab={params.tab}
          availableYears={data.availableYears}
          selectedCompetitionKey={data.selectedCompetitionKey}
          selectedYear={data.selectedYear}
          tournaments={data.tournaments}
        />
      </SectionHeader>

      <FixtureContent
        activeTab={params.tab}
        canManage={canManageFixture}
        coachName={coachName}
        canRegisterPlayers={canRegisterPlayers}
        canShareAlternateResultFormats={canManageFixture}
        canUploadMedia={canUploadMedia}
        data={data}
        playerOptions={playerOptions}
        selectedRoundKeys={toArray(params.round)}
        selectedTeamNames={toArray(params.team)}
        teamProfiles={teamsData.teams}
      />
    </main>
  );
}

function toArray(value?: string | string[]) {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}
