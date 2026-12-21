import { logServerError } from "@/lib/log-server-error";
import { AppRecordStore } from "@/services/database/app-record-store";
import { DataServiceError } from "@/services/data-service-error";
import {
  loadVotingSources,
  type VotingReaders,
} from "@/services/database/player-of-match/load-voting-sources";
import { invalidatePlayerOfMatchCache } from "@/services/database/records/shared/cache";
import { prepareVote } from "@/services/database/player-of-match/prepare-vote";
import type { SubmitPlayerOfMatchVoteInput } from "@/types/player-of-match";

/** Only a unique-key violation means another request already saved this ballot. */
export async function submitPlayerOfMatchVote(
  input: SubmitPlayerOfMatchVoteInput,
  read: VotingReaders,
) {
  const { matches, votes } = await loadVotingSources(read);
  const vote = prepareVote(input, matches, votes);
  try {
    await new AppRecordStore().insert("player-of-match-votes", vote.id, vote);
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      throw new DataServiceError(
        "Ya registraste tu voto a este partido.",
        "CONFIGURATION_ERROR",
      );
    }
    logServerError("mvp.vote_write_failed", error);
    throw new DataServiceError(
      "No se pudo registrar el voto. Volvé a intentarlo.",
      "DATABASE_ERROR",
    );
  }
  invalidatePlayerOfMatchCache();
}
