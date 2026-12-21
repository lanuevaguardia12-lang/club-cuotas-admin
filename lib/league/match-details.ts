import "server-only";
import { logServerError } from "@/lib/log-server-error";
import { type LeagueFixtureRound, type LeagueGoalEvent } from "@/types/fixture";
import { fetchLeagueHtml } from "@/lib/league/http";
import {
  normalizeTeamName,
  extractText,
  formatPersonName,
  normalizeWhitespace,
  decodeHtml,
  stripTags,
} from "@/lib/league/html";
import { stripGoalCountMarker, parseGoalCountMarker } from "@/lib/fixture-goals";

export async function enrichFixtureRoundsWithDetails(rounds: LeagueFixtureRound[]) {
  const matches = rounds.flatMap((round) => round.matches);
  const detailEntries = matches
    .filter((match) => match.status === "played" && match.detailUrl)
    .map((match) => [match.id, match.detailUrl!] as const);

  if (detailEntries.length === 0) {
    return rounds;
  }

  const detailResults = await Promise.allSettled(
    detailEntries.map(async ([id, detailUrl]) => {
      const html = await fetchLeagueHtml(detailUrl, { ajax: true });

      return [id, parseMatchResultDetail(html)] as const;
    }),
  );
  const failed = detailResults.find((result) => result.status === "rejected");
  if (failed) logServerError("league.details_failed", failed.reason);
  const detailsByMatchId = new Map(
    detailResults.flatMap((result) =>
      result.status === "fulfilled" ? [result.value] : [],
    ),
  );

  return rounds.map((round) => ({
    ...round,
    matches: round.matches.map((match) => {
      const detail = detailsByMatchId.get(match.id);

      if (!detail) {
        return match;
      }

      return {
        ...match,
        goalEvents: detail.goalEvents,
        goals:
          detail.goalEvents.length > 0
            ? detail.goalEvents.map(formatGoalEvent)
            : match.goals,
      };
    }),
  }));
}

function parseMatchResultDetail(html: string) {
  return {
    goalEvents: parseGoalEventsFromResultDetail(html),
  };
}

function parseGoalEventsFromResultDetail(html: string): LeagueGoalEvent[] {
  const goalsStart = html.search(/<div[^>]*class=["'][^"']*dr-goals\b/i);

  if (goalsStart < 0) {
    return [];
  }

  const nextSectionStart = html.indexOf('<div class="dr-section"', goalsStart + 1);
  const goalsHtml =
    nextSectionStart > goalsStart
      ? html.slice(goalsStart, nextSectionStart)
      : html.slice(goalsStart);
  const columnStarts = [
    ...goalsHtml.matchAll(/<div[^>]*class=["'][^"']*dr-goals-col\b[^"']*["'][^>]*>/gi),
  ]
    .map((match) => match.index)
    .filter((index): index is number => typeof index === "number");

  return columnStarts.flatMap((start, index): LeagueGoalEvent[] => {
    const columnHtml = goalsHtml.slice(
      start,
      columnStarts[index + 1] ?? goalsHtml.length,
    );
    const teamName = normalizeTeamName(
      extractText(
        columnHtml,
        /<div[^>]*class=["'][^"']*dr-goals-col-lbl[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
      ),
    );

    if (!teamName) {
      return [];
    }

    const goalStarts = [
      ...columnHtml.matchAll(/<div[^>]*class=["'][^"']*dr-goal-item[^"']*["'][^>]*>/gi),
    ]
      .map((match) => match.index)
      .filter((goalIndex): goalIndex is number => typeof goalIndex === "number");

    return goalStarts.flatMap((goalStart, goalIndex): LeagueGoalEvent[] => {
      const goalHtml = columnHtml.slice(
        goalStart,
        goalStarts[goalIndex + 1] ?? columnHtml.length,
      );
      const rawPlayerName = extractText(
        goalHtml,
        /<span[^>]*class=["'][^"']*dr-goal-name[^"']*["'][^>]*>([\s\S]*?)<\/span>/i,
      );
      const playerName = formatPersonName(stripGoalCountMarker(rawPlayerName));

      if (!playerName) {
        return [];
      }

      const count = parseGoalCountMarker(
        normalizeWhitespace(decodeHtml(stripTags(goalHtml))),
      );
      const goalEvent = {
        ownGoal: /dr-own-goal|en\s+contra/i.test(goalHtml),
        playerName,
        teamName,
      };

      return Array.from({ length: count }, () => goalEvent);
    });
  });
}

function formatGoalEvent(goal: LeagueGoalEvent) {
  return `${goal.playerName} (${goal.teamName}${goal.ownGoal ? ", e/c" : ""})`;
}
