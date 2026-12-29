import "server-only";
import type {
  FixtureMatchScheduleOverride,
  UpdateFixtureMatchScheduleInput,
} from "@/types/fixture";
import { AppRecordStore } from "@/services/database/app-record-store";
import {
  getFixtureOverrideArrayInput,
  getFixtureOverrideScoreInput,
} from "@/services/database/records/matches/schedule";
import {
  invalidateFixtureCache,
  invalidatePlayerOfMatchCache,
} from "@/services/database/records/shared/cache";

export async function getFixtureMatchScheduleOverrides(): Promise<
  FixtureMatchScheduleOverride[]
> {
  return new AppRecordStore().list<FixtureMatchScheduleOverride>("fixture-overrides");
}

/** Conserva campos omitidos al guardar cambios parciales de convocatoria o resultado. */
export async function updateFixtureMatchSchedule(input: UpdateFixtureMatchScheduleInput) {
  const existing = (await getFixtureMatchScheduleOverrides()).find(
    (item) => item.matchId === input.matchId,
  );
  const override: FixtureMatchScheduleOverride = {
    convokedPlayerNames: getFixtureOverrideArrayInput(
      input,
      "convokedPlayerNames",
      existing?.convokedPlayerNames,
    ),
    dateTime: input.dateTime,
    goalScorers: getFixtureOverrideArrayInput(
      input,
      "goalScorers",
      existing?.goalScorers,
    ),
    localScore: getFixtureOverrideScoreInput(input, "localScore", existing),
    localPenaltyScore: getFixtureOverrideScoreInput(input, "localPenaltyScore", existing),
    matchId: input.matchId,
    updatedAt: new Date().toISOString(),
    updatedByName: input.updatedByName,
    updatedByUserId: input.updatedByUserId,
    visitorPenaltyScore: getFixtureOverrideScoreInput(
      input,
      "visitorPenaltyScore",
      existing,
    ),
    visitorScore: getFixtureOverrideScoreInput(input, "visitorScore", existing),
  };
  await new AppRecordStore().save("fixture-overrides", override.matchId, override);
  invalidateFixtureCache();
  invalidatePlayerOfMatchCache();
}
