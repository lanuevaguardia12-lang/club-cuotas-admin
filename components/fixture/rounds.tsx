import {
  type LeagueFixtureData,
  type FixturePlayerOption,
  type LeagueFixtureRound,
} from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";
import {
  getFixtureTeamNames,
  resolveFixtureSelection,
  getFixtureRoundKey,
  filterFixtureRounds,
} from "@/lib/fixture-match-filters";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { FixtureMatchFilters } from "@/components/fixture/fixture-match-filters";
import { getTeamDisplayName } from "@/lib/team-profiles";
import { Badge } from "@/components/ui/badge";
import { FullMatchRow } from "@/components/fixture/match-row";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyInline } from "@/components/fixture/empty-inline";

export function FixtureRounds({
  canManage,
  canRegisterPlayers,
  canShareAlternateResultFormats,
  canUploadMedia,
  coachName,
  data,
  playerOptions,
  rounds,
  selectedRoundKeys,
  selectedTeamNames,
  teamProfiles,
}: {
  canManage: boolean;
  canRegisterPlayers: boolean;
  canShareAlternateResultFormats: boolean;
  canUploadMedia: boolean;
  coachName: string;
  data: LeagueFixtureData;
  playerOptions: FixturePlayerOption[];
  rounds: LeagueFixtureRound[];
  selectedRoundKeys: string[];
  selectedTeamNames: string[];
  teamProfiles: TeamProfile[];
}) {
  const teamNames = getFixtureTeamNames(rounds, data.standings);
  const teamOptionOrder = teamNames.includes(APP_TEAM_NAME)
    ? [APP_TEAM_NAME, ...teamNames.filter((name) => name !== APP_TEAM_NAME)]
    : teamNames;
  const visibleRoundKeys = resolveFixtureSelection(
    selectedRoundKeys,
    rounds.map(getFixtureRoundKey),
  );
  const visibleTeams = resolveFixtureSelection(
    selectedTeamNames,
    teamNames,
    teamNames.includes(APP_TEAM_NAME) ? [APP_TEAM_NAME] : teamNames,
  );
  const filteredRounds = filterFixtureRounds(rounds, visibleRoundKeys, visibleTeams);

  return (
    <section className="grid min-w-0 gap-4">
      <div>
        <p className="text-muted-foreground text-sm font-medium">Fixture completo</p>
        <h2 className="mt-1 text-xl font-semibold tracking-normal">Fechas del torneo</h2>
      </div>

      {rounds.length > 0 ? (
        <div className="grid min-w-0 gap-3">
          <FixtureMatchFilters
            key={JSON.stringify([
              data.selectedCompetitionKey,
              data.source.fetchedAt,
              selectedRoundKeys,
              selectedTeamNames,
            ])}
            competitionKey={data.selectedCompetitionKey}
            year={data.selectedYear}
            roundOptions={rounds.map((round) => ({
              value: getFixtureRoundKey(round),
              label: round.name,
              description: round.date,
            }))}
            teamOptions={teamOptionOrder.map((name) => ({
              value: name,
              label: getTeamDisplayName(teamProfiles, name),
            }))}
            selectedRoundKeys={visibleRoundKeys}
            selectedTeamNames={visibleTeams}
          />

          {filteredRounds.map((round, index) => (
            <details
              key={`${round.name}-${round.date}`}
              open={index === 0}
              className="border-border bg-card group min-w-0 overflow-hidden rounded-lg border"
            >
              <summary className="hover:bg-muted/40 flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-3 py-3 transition-colors sm:px-4">
                <span className="min-w-0">
                  <span className="font-semibold">{round.name}</span>
                  {round.date ? (
                    <span className="text-muted-foreground ml-2 text-sm">
                      {round.date}
                    </span>
                  ) : null}
                </span>
                <Badge className="shrink-0" variant="outline">
                  {round.matches.length}{" "}
                  {round.matches.length === 1 ? "partido" : "partidos"}
                </Badge>
              </summary>
              <div className="border-border grid min-w-0 gap-0 border-t">
                {round.matches.map((match) => (
                  <FullMatchRow
                    key={match.id}
                    canManage={canManage}
                    canRegisterPlayers={canRegisterPlayers}
                    canShareAlternateResultFormats={canShareAlternateResultFormats}
                    canUploadMedia={canUploadMedia}
                    coachName={coachName}
                    match={match}
                    matches={
                      data.allCompetitionMatches.length > 0
                        ? data.allCompetitionMatches
                        : data.matches
                    }
                    playerOptions={playerOptions}
                    standings={data.standings}
                    teamProfiles={teamProfiles}
                  />
                ))}
              </div>
            </details>
          ))}
          {filteredRounds.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-6">
                <EmptyInline
                  title="Sin partidos para estos filtros"
                  detail="Elegí otras fechas o seleccioná Todos en Equipo para ver más partidos."
                />
              </CardContent>
            </Card>
          ) : null}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-6">
            <EmptyInline title="Sin fixture" detail="La liga no devolvio partidos." />
          </CardContent>
        </Card>
      )}
    </section>
  );
}
