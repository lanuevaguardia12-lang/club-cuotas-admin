import type { PlayerOfMatchMatch, PlayerOfMatchResult } from "@/types/player-of-match";

export function getOrderedPodium(results: PlayerOfMatchResult[]) {
  return [1, 2, 3].map((rank) =>
    results.find((result) => result.rank === rank && result.points > 0),
  );
}

export function hasPodium(match: PlayerOfMatchMatch) {
  return match.totalVotes > 0 && match.results.some((r) => r.rank === 1 && r.points > 0);
}

export function podiumName(name: string) {
  const words = name.trim().split(/\s+/);
  const surname = words.pop() || "—";
  return {
    surname,
    given: words.join(" "),
    initials: ((words[0]?.[0] ?? "") + surname[0]).toUpperCase(),
  };
}
