import { logServerError } from "@/lib/log-server-error";
import { AppRecordStore } from "@/services/database/app-record-store";
import { getLeagueClubMatchesForYear } from "@/lib/league-fixture";
import { MatchesStore } from "@/services/database/matches-store";
import { canonicalizeMatchRecordsPlayers } from "@/services/database/matches/player-names";
import { mapRowsToPlayers } from "@/services/database/players/parse-player-rows";
import { applyFixtureMatchScheduleOverrides } from "@/services/database/records/matches/schedule";
import { isDroppedPlayer } from "@/services/database/records/dashboard/player-activity";
import { mergePlayerOfMatchMatches } from "@/services/database/records/matches/merge-fixture";
import {
  applyPlayerOfMatchOverrides,
  type PlayerOfMatchOverrideRecord,
} from "@/services/database/records/matches/overrides";
import type { AccountProfileRecord } from "@/services/database/records/accounts/profile";
import type { FixtureMatchScheduleOverride } from "@/types/fixture";
import type { PlayerOfMatchVote } from "@/types/player-of-match";

export interface VotingReaders {
  accounts: () => Promise<AccountProfileRecord[]>;
  playerRows: () => Promise<unknown[][]>;
  schedule: () => Promise<FixtureMatchScheduleOverride[]>;
}

/** Load persisted matches, external fixtures and friendly edits in parallel. */
export async function loadMatchSources() {
  const [sheetMatches, fixtureMatches, overrides] = await Promise.all([
    new MatchesStore().list(),
    getLeagueClubMatchesForYear().catch((error) => {
      logServerError("mvp.fixture_failed", error);
      return [];
    }),
    new AppRecordStore().list<PlayerOfMatchOverrideRecord>("player-of-match-overrides"),
  ]);
  return { sheetMatches, fixtureMatches, overrides };
}

/** Use identical match IDs and rosters for rendering and accepting a ballot. */
export async function loadVotingSources(read: VotingReaders) {
  const [
    { sheetMatches, fixtureMatches, overrides },
    votes,
    playerRows,
    fixtureOverrides,
  ] = await Promise.all([
    loadMatchSources(),
    new AppRecordStore().list<PlayerOfMatchVote>("player-of-match-votes"),
    read.playerRows().catch((error) => {
      logServerError("mvp.roster_failed", error);
      return [];
    }),
    read.schedule(),
  ]);
  const adjustedFixtureMatches = applyFixtureMatchScheduleOverrides(
    fixtureMatches,
    fixtureOverrides,
  );
  const roster = mapRowsToPlayers(playerRows);
  const players = roster.filter((player) => !isDroppedPlayer(player));
  const matches = canonicalizeMatchRecordsPlayers(
    applyPlayerOfMatchOverrides(
      mergePlayerOfMatchMatches(sheetMatches, adjustedFixtureMatches),
      overrides,
    ),
    players,
  );

  return { sheetMatches, adjustedFixtureMatches, votes, roster, players, matches };
}

/** Only display views need account photos. A vote submission skips this query. */
export async function loadDisplaySources(read: VotingReaders) {
  const [sources, accountProfiles] = await Promise.all([
    loadVotingSources(read),
    read.accounts().catch((error) => {
      logServerError("mvp.accounts_failed", error);
      return [];
    }),
  ]);
  return { ...sources, accountProfiles };
}
