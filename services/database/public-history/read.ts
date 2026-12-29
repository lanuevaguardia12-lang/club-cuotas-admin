import "server-only";
import { readLeagueSnapshot } from "@/lib/league/snapshot-cache";
import { AppRecordStore } from "@/services/database/app-record-store";
import { MatchesStore } from "@/services/database/matches-store";
import { readPublicRoster } from "@/services/database/public-sports";
import { buildPublicHistory } from "@/services/database/public-history/build";
import type { PlayerOfMatchOverrideRecord } from "@/services/database/records/matches/overrides";
import type { FixtureMatchScheduleOverride } from "@/types/fixture";
import type { PlayerOfMatchVote } from "@/types/player-of-match";

/** One cached league revision for every season. Photos stay in the public directory. */
export async function readPublicHistory() {
  const records = new AppRecordStore();
  const [snapshot, roster, matches, schedule, edits, votes] = await Promise.all([
    readLeagueSnapshot(),
    readPublicRoster(),
    new MatchesStore().list(),
    records.list<FixtureMatchScheduleOverride>("fixture-overrides"),
    records.list<PlayerOfMatchOverrideRecord>("player-of-match-overrides"),
    records.list<PlayerOfMatchVote>("player-of-match-votes"),
  ]);
  return buildPublicHistory({ snapshot, roster, matches, schedule, edits, votes });
}
