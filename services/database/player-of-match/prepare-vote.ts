import { DataServiceError } from "@/services/data-service-error";
import type { MatchRecord } from "@/types/match-attendance";
import type {
  SubmitPlayerOfMatchVoteInput,
  PlayerOfMatchVote,
} from "@/types/player-of-match";
import {
  buildPlayerLookupKeys,
  lookupSetsIntersect,
  normalizeClubPlayerName,
} from "@/services/database/players/identity";
import { findMatchPlayerName } from "@/services/database/matches/player-names";
import {
  findPlayerOfMatchRecordById,
  getPlayerOfMatchRecordIdSet,
} from "@/services/database/player-of-match/match-identity";
import { isPlayerOfMatchVoteFromVoter } from "@/services/database/player-of-match/voter";
import { isPlayerOfMatchVotingOpen } from "@/services/database/player-of-match/voting-window";

/** Validate the time window, voter identity and both choices before persisting. */
export function prepareVote(
  input: SubmitPlayerOfMatchVoteInput,
  matches: MatchRecord[],
  votes: PlayerOfMatchVote[],
): PlayerOfMatchVote {
  const match = findPlayerOfMatchRecordById(matches, input.matchId);

  if (!match) {
    throw new DataServiceError(
      "No se encontro el partido para votar.",
      "CONFIGURATION_ERROR",
    );
  }

  if (!isPlayerOfMatchVotingOpen(match)) {
    throw new DataServiceError(
      "La votacion de este partido todavia no esta abierta o ya cerro.",
      "CONFIGURATION_ERROR",
    );
  }

  const voterLookupKeys = buildPlayerLookupKeys(
    input.voterUserId,
    input.voterPlayerId,
    input.voterName,
  );

  const matchIds = getPlayerOfMatchRecordIdSet(match);
  if (
    votes.some(
      (vote) =>
        matchIds.has(vote.matchId) && isPlayerOfMatchVoteFromVoter(vote, voterLookupKeys),
    )
  ) {
    throw new DataServiceError(
      "Ya votaste a este partido con este usuario.",
      "CONFIGURATION_ERROR",
    );
  }

  const firstVotePlayerName = findMatchPlayerName(
    match.players,
    input.firstVotePlayerName,
  );
  const secondVotePlayerName = findMatchPlayerName(
    match.players,
    input.secondVotePlayerName,
  );

  if (!firstVotePlayerName || !secondVotePlayerName) {
    throw new DataServiceError(
      "Solo se puede votar a jugadores que participaron en ese partido.",
      "CONFIGURATION_ERROR",
    );
  }

  if (
    normalizeClubPlayerName(firstVotePlayerName) ===
    normalizeClubPlayerName(secondVotePlayerName)
  ) {
    throw new DataServiceError("Elegí dos jugadores distintos.", "CONFIGURATION_ERROR");
  }

  const firstVoteLookupKeys = buildPlayerLookupKeys(firstVotePlayerName);
  const secondVoteLookupKeys = buildPlayerLookupKeys(secondVotePlayerName);
  const shouldBlockSelfVote = (input.voterRole ?? "player") === "player";

  if (
    shouldBlockSelfVote &&
    (lookupSetsIntersect(voterLookupKeys, firstVoteLookupKeys) ||
      lookupSetsIntersect(voterLookupKeys, secondVoteLookupKeys))
  ) {
    throw new DataServiceError("No podés votarte a vos mismo.", "CONFIGURATION_ERROR");
  }

  return {
    id: `${match.id}:${input.voterUserId}`,
    matchId: match.id,
    matchDate: match.date,
    rival: match.rival,
    voterUserId: input.voterUserId,
    voterPlayerId: input.voterPlayerId,
    voterRole: input.voterRole,
    voterName: input.voterName,
    firstVotePlayerName,
    secondVotePlayerName,
    createdAt: new Date().toISOString(),
  };
}
