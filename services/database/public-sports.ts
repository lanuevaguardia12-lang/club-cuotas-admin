import { publicSchedule } from "@/services/database/public-schedule";
import "server-only";
import { normalizeText } from "@/lib/normalize-text";
import {
  coachStats,
  type CoachAttendance,
} from "@/services/database/records/coach/sports";
import { APP_TEAM_NAME, getLeagueFixtureData } from "@/lib/league-fixture";
import { getArgentinaDateIso } from "@/lib/player-of-match/argentina-date";
import { normalizeTeamProfileKey } from "@/lib/team-profiles";
import { directoryDatabase } from "@/services/database/directory-store";
import { createMatchPlayerNameResolver } from "@/services/database/matches/player-names";
import { PLAYER_PROFILE_SEASON_START_DATE } from "@/services/database/player-of-match/attendance-summary";
import { applyFixtureMatchScheduleOverrides } from "@/services/database/records/matches/schedule";
import type {
  FixtureMatchScheduleOverride,
  LeagueFixtureData,
  LeagueFixtureMatch,
} from "@/types/fixture";

type SquadMember = {
  id: string;
  name: string;
  number: string;
  category: string;
  role: string;
  foot: string;
  photo: string;
  matches: number;
};
type Badge = { name: string; short: string; image: string };

export async function readPublicDirectory() {
  const sql = directoryDatabase();
  const today = getArgentinaDateIso(new Date());
  const [roster, teams] = await Promise.all([
    sql<SquadMember[]>`
      select p.id, p.name, p.data->>'jerseyNumber' as number,
        p.data->>'category' as category, p.data->>'position' as role,
        p.data->>'preferredFoot' as foot, p.data->>'profilePhotoDataUrl' as photo,
        (select count(distinct a.match_id)::int from club_matches.attendances a
          join club_matches.matches m on m.id = a.match_id
          where a.player_id=p.id and m.date between ${PLAYER_PROFILE_SEASON_START_DATE} and ${today}) as matches
      from club_directory.players p
      where p.status='active' and coalesce(p.data->>'leftAt','')=''
      order by p.name, p.id`,
    sql<Badge[]>`select name, data->>'shortName' as short, data->>'crestDataUrl' as image
      from club_directory.teams where coalesce(data->>'crestDataUrl','') <> ''`,
  ]);
  return publicDirectory(roster, teams);
}

const hiddenFromSquad = new Set(["tomas bentancourt", "joaquin herrera"]);

export function publicDirectory(roster: SquadMember[], teams: Badge[]) {
  return {
    teams: teams
      .filter((team) => raster(team.image))
      .map(({ name, short, image }) => ({ name, short, image })),
    players: roster
      .filter((player) => !hiddenFromSquad.has(normalizeText(player.name)))
      .map((player) => ({
        name: player.name,
        category: player.category,
        number: player.number,
        role: player.role,
        foot: player.foot,
        portrait: raster(player.photo),
        matches: player.matches,
      })),
  };
}

export function readPublicRoster() {
  const sql = directoryDatabase();
  return sql<
    Pick<SquadMember, "id" | "name">[]
  >`select id,name from club_directory.players
      where status='active' and coalesce(data->>'leftAt','')=''`;
}

export async function readPublicFixture() {
  const sql = directoryDatabase();
  const [league, roster, overrides, attendances] = await Promise.all([
    getLeagueFixtureData(),
    readPublicRoster(),
    sql<
      { data: FixtureMatchScheduleOverride }[]
    >`select data from club_app.records where kind='fixture-overrides'`,
    sql<
      CoachAttendance[]
    >`select date::text as date, data->>'rival' as rival, data->>'sourceType' as kind, data->>'fixtureId' as "fixtureId" from club_matches.matches where data->>'coachAttended'='true'`,
  ]);
  return buildPublicSports(
    league,
    roster,
    overrides.map((row) => row.data),
    attendances,
  );
}

function raster(value: string) {
  return /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/i.test(value)
    ? value
    : null;
}

function score(home?: number, away?: number) {
  return typeof home === "number" && typeof away === "number" ? [home, away] : null;
}

export function publicMatch(
  match: LeagueFixtureMatch,
  resolve: (name: string) => string,
) {
  const result = score(match.localScore, match.visitorScore);
  const scorers = [match.localTeam, match.visitorTeam].map((team, index) => {
    const goals = match.goalEvents.filter(
      (event) =>
        normalizeTeamProfileKey(event.teamName) === normalizeTeamProfileKey(team),
    );
    // Official events precede manual additions. Never count more than the score.
    return goals.slice(0, result?.[index] ?? 0).map((event) => ({
      name: team === APP_TEAM_NAME ? resolve(event.playerName) : event.playerName,
      own: Boolean(event.ownGoal),
    }));
  });
  return {
    home: match.localTeam,
    away: match.visitorTeam,
    date: match.dateIso,
    time: match.time.match(/\d{1,2}:\d{2}/)?.[0] ?? null,
    tournament: match.competitionName,
    division: match.categoryName,
    round: match.round,
    score: result,
    penalties: score(match.localPenaltyScore, match.visitorPenaltyScore),
    scorers,
  };
}

export function publicPlayerResolver(roster: Pick<SquadMember, "id" | "name">[]) {
  const lookup = createMatchPlayerNameResolver(roster);
  const resolve = (name: string) => {
    const [surname, given] = name.split(",").map((part) => part.trim());
    if (!given) return lookup(name);
    const full = lookup(given + " " + surname);
    if (roster.some((p) => p.name === full)) return full;
    const short = lookup(given.split(" ")[0] + " " + surname);
    return roster.some((p) => p.name === short) ? short : full;
  };
  return resolve;
}

/** Shared public fields for the home table and every tournament division. */
export function publicStandings(rows: LeagueFixtureData["standings"]) {
  return rows.map((row) => ({
    position: row.position,
    team: row.teamName,
    played: row.played,
    won: row.won,
    drawn: row.drawn,
    lost: row.lost,
    gf: row.goalsFor,
    ga: row.goalsAgainst,
    points: row.points,
  }));
}

export function buildPublicSports(
  league: LeagueFixtureData,
  roster: Pick<SquadMember, "id" | "name">[],
  overrides: FixtureMatchScheduleOverride[],
  attendances: CoachAttendance[] = [],
) {
  const resolve = publicPlayerResolver(roster);
  const fixtures = applyFixtureMatchScheduleOverrides(
    league.allClubMatches,
    publicSchedule(overrides),
  ).filter((match) => match.dateIso && match.isClubMatch && !match.involvesBye);
  const matches = fixtures.map((match) => publicMatch(match, resolve));
  // Only explicitly listed sports fields may cross the public boundary.
  return {
    club: APP_TEAM_NAME,
    coach: coachStats(
      attendances,
      fixtures,
      league.selectedYear,
      getArgentinaDateIso(new Date()),
    ),
    tournament: league.selectedTournamentName,
    division: league.selectedCategoryName,
    year: league.selectedYear,
    asOf: getArgentinaDateIso(new Date(league.source.fetchedAt)),
    standings: publicStandings(league.standings),
    matches,
  };
}
