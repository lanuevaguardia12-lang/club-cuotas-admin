import { publicSchedule } from "@/services/database/public-schedule";
import { historyMatcher } from "@/services/database/public-history/link";
import "server-only";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { getTournamentYear } from "@/lib/league/competitions";
import { buildNextMatches, dedupeLeagueMatches } from "@/lib/league/match-lists";
import { selectCompetition } from "@/lib/league/select-competition";
import type { LeagueSnapshot } from "@/lib/league/types";
import { getArgentinaDateIso } from "@/lib/player-of-match/argentina-date";
import { canonicalizeMatchRecordsPlayers } from "@/services/database/matches/player-names";
import { formatMatches } from "@/services/database/player-of-match/format-matches";
import {
  publicMatch,
  publicPlayerResolver,
  publicStandings,
} from "@/services/database/public-sports";
import { publicPodium } from "@/services/database/public-history/podium";
import { publicRankings } from "@/services/database/public-history/rankings";
import { applyFixtureMatchScheduleOverrides } from "@/services/database/records/matches/schedule";
import {
  createFixturePlayerOfMatchId,
  mergePlayerOfMatchMatches,
} from "@/services/database/records/matches/merge-fixture";
import {
  applyPlayerOfMatchOverrides,
  type PlayerOfMatchOverrideRecord,
} from "@/services/database/records/matches/overrides";
import type { FixtureMatchScheduleOverride } from "@/types/fixture";
import type { AttendanceMatch } from "@/types/match-attendance";
import type { PlayerOfMatchVote } from "@/types/player-of-match";

type Sources = {
  snapshot: LeagueSnapshot;
  roster: { id: string; name: string }[];
  matches: AttendanceMatch[];
  schedule: FixtureMatchScheduleOverride[];
  edits: PlayerOfMatchOverrideRecord[];
  votes: PlayerOfMatchVote[];
};

/** Join all seasons using the same stable and legacy IDs as the ballot screen. */
export function buildPublicHistory({
  snapshot,
  roster,
  matches,
  schedule,
  edits,
  votes,
}: Sources) {
  const today = getArgentinaDateIso(new Date());
  const resolve = publicPlayerResolver(roster);
  const selected = selectCompetition(snapshot, {});
  const localSchedule = publicSchedule(schedule);
  const groups = snapshot.competitions.flatMap(
    ({ tournament, category, rounds, standings }) => {
      const fixtures = dedupeLeagueMatches(
        applyFixtureMatchScheduleOverrides(
          rounds.flatMap((round) => round.matches).filter((m) => !m.involvesBye),
          localSchedule,
        ),
      );
      const [next] = buildNextMatches(
        fixtures.filter((m) => m.isClubMatch && m.dateIso && m.dateIso >= today),
      );
      const games = fixtures.filter((m) =>
        m.dateIso
          ? m.dateIso < today || (m.dateIso === today && m.status === "played")
          : m.status === "played",
      );
      const clubGames = games.filter((m) => m.isClubMatch);
      if (!clubGames.length && !next) return [];
      const year =
        getTournamentYear(tournament.name) ??
        Number((clubGames[0]?.dateIso ?? next?.dateIso)?.slice(0, 4));
      return [
        {
          tournament: tournament.name,
          division: category.name,
          year,
          clubGames,
          standings: publicStandings(standings),
          next: next ? publicMatch(next, resolve) : null,
          current:
            tournament.id === selected.tournament.id &&
            category.id === selected.category.id,
          ...publicRankings(games, standings, resolve),
        },
      ];
    },
  );
  const fixtures = dedupeLeagueMatches(groups.flatMap((group) => group.clubGames));
  const records = canonicalizeMatchRecordsPlayers(
    applyPlayerOfMatchOverrides(
      mergePlayerOfMatchMatches(matches, fixtures, historyMatcher(matches, fixtures)),
      edits,
    ),
    roster,
  );
  const results = new Map(
    formatMatches(records, votes).map((match) => [match.id, match]),
  );
  const included = new Set(fixtures);
  const competitions = groups
    .map(({ clubGames, ...competition }) => ({
      ...competition,
      matches: clubGames
        .filter((m) => included.has(m))
        .map((m) => {
          const id = createFixturePlayerOfMatchId(m);
          const result = results.get(id);
          results.delete(id);
          return { ...publicMatch(m, resolve), podium: publicPodium(result) };
        }),
    }))
    .filter((group) => group.matches.length || group.next);

  // Attendance-only matches (including friendlies) have no official home side or score.
  for (const match of results.values()) {
    if (!match.date || match.date > today || !match.rival || !match.players.length)
      continue;
    const year = Number(match.date.slice(0, 4));
    const tournament = match.sourceLabel;
    let group = competitions.find(
      (entry) =>
        !entry.division && entry.year === year && entry.tournament === tournament,
    );
    if (!group) {
      group = {
        year,
        tournament,
        division: "",
        current: false,
        standings: [],
        next: null,
        matches: [],
        scorers: [],
        defenses: [],
      };
      competitions.push(group);
    }
    group.matches.push({
      date: match.date,
      time: null,
      tournament,
      division: "",
      round: "",
      home: APP_TEAM_NAME,
      away: match.rival,
      score: null,
      penalties: null,
      scorers: [[], []],
      podium: publicPodium(match),
    });
  }
  return { club: APP_TEAM_NAME, competitions };
}
