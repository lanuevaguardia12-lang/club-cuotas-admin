import "server-only";
import { type LeagueFixtureMatch, type LeagueScorerRow } from "@/types/fixture";
import { normalizeTextKey } from "@/lib/league/html";

export function buildScorerRows(matches: LeagueFixtureMatch[]): LeagueScorerRow[] {
  const scorers = new Map<string, LeagueScorerRow>();

  for (const goal of matches.flatMap((match) => match.goalEvents)) {
    if (goal.ownGoal) {
      continue;
    }

    const key = `${normalizeTextKey(goal.playerName)}|${normalizeTextKey(goal.teamName)}`;
    const existing = scorers.get(key);

    scorers.set(key, {
      goals: (existing?.goals ?? 0) + 1,
      playerName: existing?.playerName ?? goal.playerName,
      teamName: existing?.teamName ?? goal.teamName,
    });
  }

  return [...scorers.values()].sort(
    (left, right) =>
      right.goals - left.goals ||
      left.playerName.localeCompare(right.playerName, "es-AR"),
  );
}
