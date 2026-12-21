import { type FixtureContentProps } from "@/components/fixture/fixture-props";
import {
  getStandingsClassifications,
  type StandingClassificationStyle,
  getStandingClassificationStyle,
} from "@/lib/standings-classification";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table2 } from "lucide-react";
import { StandingsShareButton } from "@/components/fixture/standings-share-button";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { StandingsLegend } from "@/components/fixture/standings-legend";
import { EmptyInline } from "@/components/fixture/empty-inline";
import { type LeagueFixtureMatch, type LeagueStandingRow } from "@/types/fixture";
import { getVersusClubResult, areSameFixtureTeam } from "@/lib/fixture/team-form";
import { cn } from "@/lib/utils";
import { getOutcomeClassName } from "@/components/fixture/outcome-style";

export function StandingsTable({
  data,
  teamProfiles = [],
}: Pick<FixtureContentProps, "data" | "teamProfiles">) {
  const classifications = getStandingsClassifications(
    data.selectedCategoryName,
    data.standings,
    data.selectedTournamentName,
  );
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <CardTitle className="flex items-center gap-2 text-base">
          <Table2 className="text-primary size-4" />
          Tabla de posiciones
        </CardTitle>
        <StandingsShareButton
          categoryName={data.selectedCategoryName}
          className="sm:min-w-64"
          competitionName={data.selectedTournamentName}
          rows={data.standings}
          teamName={APP_TEAM_NAME}
          teamProfiles={teamProfiles}
        />
      </CardHeader>
      <CardContent className="p-0">
        {data.standings.length > 0 ? (
          <div className="grid gap-2">
            <UnifiedStandingsTable
              matches={data.matches}
              rows={data.standings}
              classifications={classifications}
            />
            <StandingsLegend classifications={classifications} className="px-3 pb-3" />
          </div>
        ) : (
          <EmptyInline title="Sin tabla" detail="La liga no devolvio posiciones." />
        )}
      </CardContent>
    </Card>
  );
}

function UnifiedStandingsTable({
  matches,
  rows,
  classifications,
}: {
  matches: LeagueFixtureMatch[];
  rows: LeagueStandingRow[];
  classifications: StandingClassificationStyle[];
}) {
  return (
    <div className="border-border max-h-[72dvh] overflow-y-auto border-t">
      <table className="w-full table-fixed text-[0.68rem] leading-tight sm:text-sm">
        <thead className="bg-muted text-muted-foreground sticky top-0 z-10">
          <tr>
            <th className="w-7 px-1 py-1.5 text-left font-semibold sm:w-10">#</th>
            <th className="px-1 py-1.5 text-left font-semibold">Equipo</th>
            <th className="w-9 px-1 py-1.5 text-center text-[0.6rem] font-semibold sm:w-16 sm:text-sm">
              Puntos
            </th>
            <th className="w-10 px-1 py-1.5 text-center font-semibold sm:w-14">VS</th>
            <th className="w-7 px-1 py-1.5 text-center font-semibold sm:w-12">PJ</th>
            <th className="w-7 px-1 py-1.5 text-center font-semibold sm:w-10">G</th>
            <th className="w-7 px-1 py-1.5 text-center font-semibold sm:w-10">E</th>
            <th className="w-7 px-1 py-1.5 text-center font-semibold sm:w-10">P</th>
            <th className="w-8 px-1 py-1.5 text-center font-semibold sm:w-12">+/-</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const versus = getVersusClubResult(matches, row.teamName);
            const classification = getStandingClassificationStyle(
              row.position,
              classifications,
            );
            const isClub = row.isClub || areSameFixtureTeam(row.teamName, APP_TEAM_NAME);

            return (
              <tr
                key={`${row.position}-${row.teamName}`}
                title={classification?.label}
                className={cn(
                  "border-border border-t transition-colors",
                  classification?.rowClassName ?? "bg-card",
                  isClub &&
                    "border-y-2 border-yellow-300 font-semibold shadow-[inset_4px_0_0_#f4ce0f] dark:border-yellow-400/70",
                )}
              >
                <td className="px-1 py-1.5">
                  <span
                    className={cn(
                      "inline-grid size-5 place-items-center rounded-sm text-[0.65rem] font-bold sm:size-7 sm:rounded-md sm:text-xs",
                      classification?.badgeClassName ?? "bg-muted text-muted-foreground",
                      isClub && "ring-2 ring-yellow-100 dark:ring-yellow-100/40",
                    )}
                  >
                    {row.position}
                  </span>
                </td>
                <td className="px-1 py-1.5" title={row.teamName}>
                  <span
                    className={cn(
                      "line-clamp-2 break-words sm:line-clamp-1",
                      isClub && "font-bold",
                    )}
                  >
                    {row.teamName}
                  </span>
                </td>
                <td
                  className={cn(
                    "px-1 py-1.5 text-center font-bold",
                    isClub && "text-yellow-700 dark:text-yellow-200",
                  )}
                >
                  {row.points}
                </td>
                <td className="px-1 py-1.5 text-center">
                  {isClub ? (
                    <span className="text-muted-foreground">-</span>
                  ) : (
                    <span
                      className={cn(
                        "inline-flex min-w-8 justify-center rounded-sm px-1 py-0.5 text-[0.58rem] font-bold sm:min-w-9 sm:rounded-md sm:text-[0.68rem]",
                        getOutcomeClassName(versus.kind),
                      )}
                    >
                      {versus.label}
                    </span>
                  )}
                </td>
                <td className="px-1 py-1.5 text-center">{row.played}</td>
                <td className="px-1 py-1.5 text-center">{row.won}</td>
                <td className="px-1 py-1.5 text-center">{row.drawn}</td>
                <td className="px-1 py-1.5 text-center">{row.lost}</td>
                <td className="px-1 py-1.5 text-center">
                  {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
