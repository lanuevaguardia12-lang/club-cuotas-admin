import type { PlayerAttendanceSummary } from "@/types/account";
import type { LeagueFixtureMatch } from "@/types/fixture";
import type { PlayerOfMatchData } from "@/types/player-of-match";
import type { PlayerSportsProfile } from "@/types/players";
import { countPlayerGoals } from "@/services/database/count-player-goals";
import { buildPlayerAttendanceSummary } from "@/services/database/player-of-match/attendance-summary";
import { countPlayerOfMatchWins } from "@/services/database/player-of-match/count-wins";
import { buildPlayerPhotoMap } from "@/services/database/player-of-match/player-photos";
import { canonicalizeMatchRecordsPlayers } from "@/services/database/matches/player-names";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import type { PlayerRecord } from "@/types/players";
import type { MatchRecord } from "@/types/match-attendance";
import type { AccountProfileRecord } from "@/services/database/records/accounts/profile";
export type PlayerSportsSummary = PlayerSportsProfile & {
  attendance?: PlayerAttendanceSummary;
};

interface SportsSources {
  roster: PlayerRecord[];
  sheetMatches: MatchRecord[];
  adjustedFixtureMatches: LeagueFixtureMatch[];
  accountProfiles: AccountProfileRecord[];
  data: Pick<PlayerOfMatchData, "matches">;
}

/** Use registered attendance for streaks, independently of the selected fee year. */
export function buildPlayerSportsProfile(
  playerId: string,
  { roster, sheetMatches, adjustedFixtureMatches, accountProfiles, data }: SportsSources,
): PlayerSportsSummary {
  const player = roster.find((candidate) => candidate.id === playerId);
  if (!player) return {};

  const attendance = buildPlayerAttendanceSummary(
    player,
    canonicalizeMatchRecordsPlayers(sheetMatches, roster),
  );
  const photos = buildPlayerPhotoMap([player.name], accountProfiles, [player]);
  const decided = data.matches.filter(
    (match) =>
      match.votingStatus === "closed" &&
      match.results.some((result) => result.points > 0),
  );

  return {
    attendance,
    jerseyNumber: player.jerseyNumber,
    position: player.position,
    preferredFoot: player.preferredFoot,
    photo: photos.get(normalizeClubPlayerName(player.name)),
    played: attendance.totalMatches ? attendance.attendedMatches : undefined,
    bestStreak: attendance.totalMatches ? attendance.bestStreak : undefined,
    currentStreak: attendance.totalMatches ? attendance.currentStreak : undefined,
    mvps: decided.length ? countPlayerOfMatchWins(player, decided) : undefined,
    goals: countPlayerGoals(player, roster, adjustedFixtureMatches),
  };
}
