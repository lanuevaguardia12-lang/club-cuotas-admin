import "server-only";
import { type LeagueCompetitionTarget } from "@/lib/league/types";
import {
  type LeagueFixtureRound,
  type LeagueFixtureMatch,
  type LeagueGoalEvent,
  type LeagueMatchStatus,
} from "@/types/fixture";
import {
  extractText,
  normalizeTeamName,
  isSourceTeamName,
  decodeHtml,
  stripTags,
  normalizeWhitespace,
} from "@/lib/league/html";
import {
  parseSpanishFixtureDate,
  compareFixtureRoundsBySchedule,
} from "@/lib/league/schedule";
import { getLeagueCompetitionKind } from "@/lib/league/competitions";
import { LEAGUE_BASE_URL } from "@/lib/league/config";

export function parseFixtureRounds(
  html: string,
  competition: LeagueCompetitionTarget,
): LeagueFixtureRound[] {
  const fragments = html
    .split(/(?=<div class=["']alt-round["'][^>]*>)/i)
    .filter((fragment) => /^<div class=["']alt-round["'][^>]*>/i.test(fragment.trim()));
  const year = Number(/\b(20\d{2})\b/.exec(competition.tournament.name)?.[1]);

  return fragments
    .map((roundHtml) => {
      const name =
        extractText(
          roundHtml,
          /<span[^>]*class=["'][^"']*alt-round-badge[^"']*["'][^>]*>([\s\S]*?)<\/span>/i,
        ) || "Fecha";
      const date =
        extractText(
          roundHtml,
          /<span[^>]*class=["'][^"']*alt-round-date[^"']*["'][^>]*>([\s\S]*?)<\/span>/i,
        ) || "";
      const dateIso = parseSpanishFixtureDate(date, year);
      const matches = parseRoundMatches(roundHtml, name, date, dateIso, competition);

      return {
        name,
        date,
        matches,
      };
    })
    .filter((round) => round.matches.length > 0)
    .sort(compareFixtureRoundsBySchedule);
}

function parseRoundMatches(
  roundHtml: string,
  round: string,
  roundDate: string,
  dateIso?: string,
  competition?: LeagueCompetitionTarget,
) {
  const safeCompetition =
    competition ??
    ({
      tournament: { id: "fallback", name: "Liga Country Sur" },
      category: { id: "fallback", name: "Primera", tournamentId: "fallback" },
    } satisfies LeagueCompetitionTarget);
  const competitionKind = getLeagueCompetitionKind(
    safeCompetition.tournament.name,
    safeCompetition.category.name,
  );

  const starts = [...roundHtml.matchAll(/<div class=["']alt-match\b[^"']*["'][^>]*>/gi)]
    .map((match) => match.index)
    .filter((index): index is number => typeof index === "number");

  return starts
    .map((start, index): LeagueFixtureMatch | undefined => {
      const matchHtml = roundHtml.slice(start, starts[index + 1] ?? roundHtml.length);
      const id =
        /data-fixture-hashed=["']([^"']+)["']/i.exec(matchHtml)?.[1] ??
        `${round}-${index + 1}`;
      const time = extractText(
        matchHtml,
        /<div[^>]*class=["'][^"']*amd-time[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
      );
      const localTeam = normalizeTeamName(
        extractText(
          matchHtml,
          /<div[^>]*class=["'][^"']*amd-team[^"']*amd-local[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
        ),
      );
      const visitorTeam = normalizeTeamName(
        extractText(
          matchHtml,
          /<div[^>]*class=["'][^"']*amd-team[^"']*amd-visitor[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
        ),
      );

      if (!localTeam || !visitorTeam) {
        return undefined;
      }

      const scoreText = extractText(
        matchHtml,
        /<div[^>]*class=["'][^"']*amd-score[^"']*["'][^>]*>([\s\S]*?)<\/div>/i,
      );
      const score = parseScore(scoreText);
      const status = parseMatchStatus(matchHtml, score, dateIso);
      const detailUrl = parseDetailUrl(matchHtml);
      const goalEvents: LeagueGoalEvent[] = [];
      const goals = parseDetailList(matchHtml, ["gol", "goles"]);
      const cards = parseDetailList(matchHtml, ["tarjeta", "amonestacion"]);
      const isClubMatch = isSourceTeamName(localTeam) || isSourceTeamName(visitorTeam);
      const involvesBye =
        /^(libre|bye)$/i.test(localTeam) || /^(libre|bye)$/i.test(visitorTeam);

      return {
        id: createLeagueMatchId(safeCompetition, id),
        competitionKind,
        competitionName: safeCompetition.tournament.name,
        categoryName: safeCompetition.category.name,
        round,
        roundDate,
        dateIso,
        time,
        localTeam,
        visitorTeam,
        status,
        localScore: score?.local,
        visitorScore: score?.visitor,
        detailUrl,
        goalEvents,
        goals,
        cards,
        isClubMatch,
        involvesBye,
      };
    })
    .filter((match): match is LeagueFixtureMatch => Boolean(match));
}

function createLeagueMatchId(competition: LeagueCompetitionTarget, fixtureId: string) {
  return `${competition.tournament.id}:${competition.category.id}:${fixtureId}`;
}

function parseMatchStatus(
  matchHtml: string,
  score: { local: number; visitor: number } | undefined,
  dateIso?: string,
): LeagueMatchStatus {
  if (score || /badge-fin|finalizad|jugad/i.test(matchHtml)) {
    return "played";
  }

  if (dateIso && new Date(`${dateIso}T23:59:59-03:00`) < new Date()) {
    return "without-result";
  }

  return "pending";
}

function parseScore(value: string) {
  const match = /(\d+)\s*[-–]\s*(\d+)/.exec(value);

  if (!match) {
    return undefined;
  }

  return {
    local: Number(match[1]),
    visitor: Number(match[2]),
  };
}

function parseDetailUrl(matchHtml: string) {
  const raw =
    /data-detail-url=["']([^"']+)["']/i.exec(matchHtml)?.[1] ??
    /href=["']([^"']+)["'][^>]*class=["'][^"']*modal-load/i.exec(matchHtml)?.[1];

  if (!raw) {
    return undefined;
  }

  return raw.startsWith("http") ? raw : `${LEAGUE_BASE_URL}${raw}`;
}

function parseDetailList(matchHtml: string, labels: string[]) {
  const items = [
    ...matchHtml.matchAll(/<(?:li|span|div)[^>]*>([\s\S]*?)<\/(?:li|span|div)>/gi),
  ]
    .map((match) => decodeHtml(stripTags(match[1])))
    .map(normalizeWhitespace)
    .filter(Boolean);

  return items.filter((item) =>
    labels.some((label) => item.toLowerCase().includes(label.toLowerCase())),
  );
}
