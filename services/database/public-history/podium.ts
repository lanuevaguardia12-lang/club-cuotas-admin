import { getOrderedPodium } from "@/lib/player-of-match/podium";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";

/** Publish only final places, never a ballot, lineup or voter identity. */
export function publicPodium(match?: PlayerOfMatchMatch) {
  if (match?.votingStatus !== "closed") return [];
  return getOrderedPodium(match.results).flatMap((place) =>
    place ? [{ rank: place.rank, name: place.playerName, points: place.points }] : [],
  );
}
