import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { EmptySection } from "@/components/layout/empty-section";
import { TeamDirectoryContent } from "@/components/teams/team-directory-content";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import {
  APP_TEAM_NAME,
  applyLeagueFixtureScheduleOverrides,
  getLeagueFixtureData,
} from "@/lib/league-fixture";
import { collectTeamNames } from "@/lib/teams/collect-team-names";
import { getDataService } from "@/services/data-service";
import { logServerError } from "@/lib/log-server-error";

export const dynamic = "force-dynamic";

export default async function TeamsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!hasPermission(user, "teams:manage")) {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Equipos"
        description="Tu rol no tiene permisos para administrar equipos."
      />
    );
  }

  const dataService = getDataService();
  const [teamsData, fixture] = await Promise.all([
    dataService.getTeamsData(),
    getFixtureDataWithOverrides(),
  ]);

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Fixture"
        title="Equipos"
        description="Administrá los nombres y escudos que aparecen en los partidos y las placas."
      />

      <TeamDirectoryContent
        data={teamsData}
        detectedTeamNames={collectTeamNames(fixture, APP_TEAM_NAME)}
      />
    </main>
  );
}

async function getFixtureDataWithOverrides() {
  const dataService = getDataService();
  const [fixture, overrides] = await Promise.all([
    getLeagueFixtureData(),
    dataService.getFixtureMatchScheduleOverrides().catch((error) => {
      logServerError("team.schedule_overrides_failed", error);
      return [];
    }),
  ]);

  return applyLeagueFixtureScheduleOverrides(fixture, overrides);
}
