import "server-only";
import {
  matchStorageHeaders,
  buildMatchStorageRow,
} from "@/services/database/matches/match-rows";
import { mapRowsToMatches } from "@/services/database/records/matches/parse-rows";
import { mapRowsToPlayerAttendanceSnapshots } from "@/services/database/records/matches/snapshots";
import { buildPlayerAttendanceSummary } from "@/services/database/player-of-match/attendance-summary";
import { canonicalizeMatchRecordsPlayers } from "@/services/database/matches/player-names";
import type { PlayerRecord } from "@/types/players";
import {
  buildPlayerLookupKeys,
  playerMatchesLookup,
} from "@/services/database/players/identity";

export const matchesCodec = {
  headers: matchStorageHeaders,
  parse: mapRowsToMatches,
  row: buildMatchStorageRow,
  parseSnapshots: mapRowsToPlayerAttendanceSnapshots,
  summary: buildPlayerAttendanceSummary,
  canonicalize: canonicalizeMatchRecordsPlayers,
  resolvePlayerId(name: string, players: PlayerRecord[]) {
    const keys = buildPlayerLookupKeys(name);
    const matches = players.filter((p) => playerMatchesLookup(p, keys));
    return matches.length === 1 ? matches[0].id : undefined;
  },
};
