import { getLeastBeatenRows } from "@/lib/fixture/rankings";
import { buildScorerRows } from "@/lib/league/scorers";
import { publicMatch } from "@/services/database/public-sports";
import type { LeagueFixtureMatch, LeagueStandingRow } from "@/types/fixture";

/** Keep each division separate. Count the same goals that appear on the match card. */
export function publicRankings(
  matches: LeagueFixtureMatch[],
  standings: LeagueStandingRow[],
  resolve: (name: string) => string,
) {
  const games = matches.map((match) => {
    const { scorers, home, away } = publicMatch(match, resolve);
    const goalEvents = scorers.flatMap((side, i) =>
      side.map(({ name, own }) => ({
        playerName: name,
        teamName: i === 0 ? home : away,
        ownGoal: own,
      })),
    );
    return { ...match, goalEvents };
  });
  return {
    scorers: buildScorerRows(games).map(({ playerName, teamName, goals }) => ({
      name: playerName,
      team: teamName,
      goals,
    })),
    defenses: getLeastBeatenRows(standings.filter((row) => row.played > 0)).map(
      ({ teamName, played, goalsAgainst }) => ({
        team: teamName,
        played,
        against: goalsAgainst,
      }),
    ),
  };
}
