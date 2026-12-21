import "server-only";
import type {
  UpdateFixtureMatchScheduleInput,
  FixtureMatchScheduleOverride,
  LeagueFixtureMatch,
} from "@/types/fixture";
import { createMatchOverrideMapper } from "@/lib/league/apply-match-override";
import { parseClubDateTime } from "@/services/database/records/shared/dates";

export function getFixtureOverrideArrayInput(
  input: UpdateFixtureMatchScheduleInput,
  key: "convokedPlayerNames" | "goalScorers",
  fallback: string[] = [],
) {
  return Object.hasOwn(input, key) ? (input[key] ?? []) : fallback;
}

export function getFixtureOverrideScoreInput(
  input: UpdateFixtureMatchScheduleInput,
  key: "localPenaltyScore" | "localScore" | "visitorPenaltyScore" | "visitorScore",
  fallback?: FixtureMatchScheduleOverride,
) {
  return Object.hasOwn(input, key) ? input[key] : fallback?.[key];
}

export function applyFixtureMatchScheduleOverrides(
  matches: LeagueFixtureMatch[],
  overrides: FixtureMatchScheduleOverride[],
) {
  return matches.map(createMatchOverrideMapper(overrides, splitFixtureOverrideDateTime));
}

/** Los archivos históricos también pueden tener día/mes/año o una fecha sin hora. */
function splitFixtureOverrideDateTime(value: string) {
  const normalized = parseClubDateTime(value)?.slice(0, 16);

  if (!normalized) {
    return {
      dateIso: undefined,
      time: undefined,
    };
  }

  const [dateIso, time] = normalized.split("T");

  return {
    dateIso,
    time,
  };
}
