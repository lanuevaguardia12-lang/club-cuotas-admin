import "server-only";
import {
  type LeagueFixtureMatch,
  type LeagueFixtureRound,
  type LeagueMatchStatus,
} from "@/types/fixture";
import { normalizeWhitespace, removeAccents } from "@/lib/league/html";

export function updateMatchDateStatus(match: LeagueFixtureMatch): LeagueFixtureMatch {
  const status = getScheduleAdjustedStatus(match, match.dateIso);
  return status === match.status ? match : { ...match, status };
}

export function compareFixtureRoundsBySchedule(
  left: LeagueFixtureRound,
  right: LeagueFixtureRound,
) {
  const dateDiff = getRoundSortValue(left) - getRoundSortValue(right);

  if (dateDiff !== 0) {
    return dateDiff;
  }

  return getRoundNumber(left.name) - getRoundNumber(right.name);
}

function getRoundSortValue(round: LeagueFixtureRound) {
  return Math.min(...round.matches.map(getMatchSortValue));
}

function getRoundNumber(name: string) {
  const value = Number(/\d+/.exec(name)?.[0]);

  return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
}

export function sortMatchesBySchedule(matches: LeagueFixtureMatch[]) {
  return [...matches].sort(
    (left, right) => getMatchSortValue(left) - getMatchSortValue(right),
  );
}

export function getMatchSortValue(match: LeagueFixtureMatch) {
  const date = match.dateIso ?? "";
  const time = /^(\d{1,2}):(\d{2})/.exec(match.time);
  const hour = time ? Number(time[1]) : 23;
  const minute = time ? Number(time[2]) : 59;
  const value = new Date(
    `${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00-03:00`,
  ).getTime();

  return Number.isNaN(value) ? Number.MAX_SAFE_INTEGER : value;
}

export function splitFixtureOverrideDateTime(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);

  if (!match) {
    return {
      dateIso: undefined,
      time: undefined,
    };
  }

  return {
    dateIso: `${match[1]}-${match[2]}-${match[3]}`,
    time: `${match[4]}:${match[5]}`,
  };
}

export function getScheduleAdjustedStatus(
  match: LeagueFixtureMatch,
  dateIso?: string,
): LeagueMatchStatus {
  if (match.status === "played" || !dateIso) {
    return match.status;
  }

  return new Date(`${dateIso}T23:59:59-03:00`) < new Date()
    ? "without-result"
    : "pending";
}

export function formatFixtureRoundDate(dateIso: string) {
  const date = new Date(`${dateIso}T12:00:00-03:00`);

  if (Number.isNaN(date.getTime())) {
    return dateIso;
  }

  return new Intl.DateTimeFormat("es-AR", {
    day: "numeric",
    month: "long",
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "long",
  })
    .format(date)
    .replace(",", "");
}

export function parseSpanishFixtureDate(value: string, year: number) {
  if (!value || !Number.isFinite(year)) {
    return undefined;
  }

  const months: Record<string, number> = {
    enero: 0,
    febrero: 1,
    marzo: 2,
    abril: 3,
    mayo: 4,
    junio: 5,
    julio: 6,
    agosto: 7,
    septiembre: 8,
    setiembre: 8,
    octubre: 9,
    noviembre: 10,
    diciembre: 11,
  };
  const normalized = normalizeWhitespace(value).toLowerCase();
  const match = /(\d{1,2})\s+de\s+([a-záéíóúñ]+)/i.exec(normalized);

  if (!match) {
    return undefined;
  }

  const day = Number(match[1]);
  const month = months[removeAccents(match[2])];

  if (!day || month === undefined) {
    return undefined;
  }

  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}
