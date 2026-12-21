import type { PlayerRecord } from "@/types/players";
import type { MatchRecord } from "@/types/match-attendance";
import type { AccountProfileRecord } from "@/services/database/records/accounts/profile";
import type { PlayerOfMatchData, PlayerOfMatchVote } from "@/types/player-of-match";
import { formatMatches } from "@/services/database/player-of-match/format-matches";
import { buildPlayerOfMatchRankings } from "@/services/database/player-of-match/rankings";
import { buildPlayerPhotoMap } from "@/services/database/player-of-match/player-photos";

/** Share one photo lookup between the match results and season rankings. */
export function buildPlayerOfMatchData({
  accountProfiles,
  cachedAt,
  currentPlayerId,
  currentUserId,
  matches,
  message,
  players,
  revalidateSeconds,
  status,
  votes,
  voterVotes,
}: {
  accountProfiles: AccountProfileRecord[];
  cachedAt: string;
  currentPlayerId?: string;
  currentUserId: string;
  matches: MatchRecord[];
  message?: string;
  players: PlayerRecord[];
  revalidateSeconds: number;
  status: PlayerOfMatchData["source"]["status"];
  votes: PlayerOfMatchVote[];
  voterVotes: PlayerOfMatchVote[];
}): PlayerOfMatchData {
  const playerNames = [
    ...players.map((player) => player.name),
    ...matches.flatMap((match) => match.players),
  ];
  const photoMap = buildPlayerPhotoMap(playerNames, accountProfiles, players);
  const formattedMatches = formatMatches(matches, votes, voterVotes, photoMap);
  const rankings = buildPlayerOfMatchRankings({
    accountProfiles,
    photoMap,
    playerNames,
    currentPlayerId,
    currentUserId,
    formattedMatches,
    matches,
    players,
  });

  return {
    matches: formattedMatches,
    rankings,
    emptyState: {
      title:
        status === "error"
          ? "No se pudo cargar la votacion"
          : "Todavia no hay partidos para votar",
      description:
        status === "error"
          ? (message ?? "Revisá la conexión con PostgreSQL.")
          : "Cuando el fixture o el formulario de partidos tengan fecha, rival y jugadores, van a aparecer aca.",
    },
    source: {
      provider: "postgresql",
      status,
      message:
        message ??
        (formattedMatches.length > 0
          ? "Partidos, fixture y votos obtenidos correctamente."
          : "PostgreSQL conectado, sin partidos cargados para votar."),
      cachedAt,
      revalidateSeconds,
    },
  };
}
