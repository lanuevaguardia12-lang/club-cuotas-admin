import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { AnnualMvpCard } from "@/components/player-of-match/annual-mvp-card";
import { PlayerOfMatchContent } from "@/components/player-of-match/player-of-match-content";
import { getAnnualMvpBallot, type AnnualMvpSurvey } from "@/lib/annual-mvp";
import { LOGIN_PATH } from "@/lib/auth/constants";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import { AnnualMvpStore } from "@/services/database/annual-mvp-store";

export const dynamic = "force-dynamic";

export default async function PlayerOfMatchPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; anio?: string }>;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect(LOGIN_PATH);
  }

  const dataService = getDataService();
  const canManage = hasPermission(user, "player-of-match:manage");
  const canVote = user.role !== "admin" && hasPermission(user, "player-of-match:vote");
  const canSeeAnnualResults = hasPermission(user, "surveys:manage");
  const [data, teamsData, annualSurveys, params] = await Promise.all([
    dataService.getPlayerOfMatchData(user.id, user.playerId),
    dataService.getTeamsData().catch(() => ({ teams: [] })),
    new AnnualMvpStore()
      .list(canSeeAnnualResults ? {} : { voterUserId: user.id })
      .catch(() => null),
    searchParams,
  ]);
  const showAnnualFirst = params.tab === "mvp-del-ano";
  const requestedYear = showAnnualFirst ? params.anio : undefined;
  const requestedSurvey = annualSurveys?.find(
    (survey) => String(survey.year) === requestedYear,
  );
  const surveys =
    annualSurveys && requestedSurvey
      ? [requestedSurvey, ...annualSurveys.filter((survey) => survey !== requestedSurvey)]
      : annualSurveys;
  const renderSurvey = (survey: AnnualMvpSurvey) => (
    <AnnualMvpCard
      key={survey.year}
      ballot={getAnnualMvpBallot(survey, user)}
      canVote={canVote}
    />
  );

  return (
    <main className="grid min-w-0 gap-6">
      <SectionHeader
        eyebrow="Votación del plantel"
        title="MVP y rachas"
        status={data.source.status}
        description="Votá al jugador del partido y consultá los resultados y las rachas del equipo."
      />

      <PlayerOfMatchContent
        key={showAnnualFirst ? `annual-${requestedYear ?? "all"}` : "mvp"}
        initialTab={showAnnualFirst ? "annual" : "mvp"}
        openAnnualMvp={surveys?.filter((survey) => !survey.closed).map(renderSurvey)}
        annualMvp={
          surveys?.length ? (
            surveys.map(renderSurvey)
          ) : (
            <p className="text-muted-foreground rounded-md border p-4 text-sm">
              {surveys
                ? "Todavía no hay votaciones de MVP del año publicadas."
                : "No se pudieron cargar las votaciones de MVP del año."}
            </p>
          )
        }
        canManage={canManage}
        canVote={canVote}
        data={data}
        teamProfiles={teamsData.teams}
        voteMode={
          user.role === "fan" ? "fan" : user.role === "coach" ? "coach" : "player"
        }
      />
    </main>
  );
}
