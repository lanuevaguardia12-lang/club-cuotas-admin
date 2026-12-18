import {
  buildPlayerLookupKeys,
  normalizeClubPhone,
} from "@/services/database/players/identity";
import type { AttendanceMatch } from "@/types/match-attendance";
import type { PlayerDirectoryData, PlayerDirectoryItem } from "@/types/players";

type Participants = NonNullable<AttendanceMatch["participants"]>;

/** A shared lookup key must never pick a player arbitrarily. */
function createLegacyResolver(players: PlayerDirectoryItem[]) {
  const owners = new Map<string, string | null>();
  for (const player of players) {
    for (const key of buildPlayerLookupKeys(
      player.id,
      player.name,
      player.email,
      normalizeClubPhone(player.phone) || "-",
    )) {
      owners.set(key, owners.has(key) ? null : player.id);
    }
  }
  return (name: string) => {
    let found: string | undefined;
    for (const key of buildPlayerLookupKeys(name)) {
      const id = owners.get(key);
      if (id === undefined) continue;
      if (id === null || (found && found !== id)) return undefined;
      found = id;
    }
    return found;
  };
}

/** Use stored identities even after a rename or removal from the current roster. */
export function createAttendanceRoster(directory: PlayerDirectoryData) {
  if (directory.source.status === "error")
    throw new Error("No se pudo obtener el plantel.");
  const byId = new Map(directory.players.map((player) => [player.id, player]));
  let legacy: ReturnType<typeof createLegacyResolver> | undefined;
  function resolve(match: AttendanceMatch) {
    const recorded: Participants =
      match.participants ?? match.players.map((playerName) => ({ playerName }));
    return recorded.map(({ playerName, playerId }) => {
      if (!playerId) {
        legacy ??= createLegacyResolver(directory.players);
        playerId = legacy(playerName);
      }
      return { playerName, playerId };
    });
  }
  return {
    forDisplay(match: AttendanceMatch) {
      const participants = resolve(match);
      const ids = participants
        .map((p) => p.playerId)
        .filter((id): id is string => Boolean(id && byId.has(id)));
      return { ...match, participants, participantPlayerIds: [...new Set(ids)] };
    },
    forSave(playerIds: string[], existing?: AttendanceMatch) {
      const selected: Participants = playerIds.map((id) => {
        const player = byId.get(id);
        if (!player) throw new Error("Uno de los jugadores seleccionados ya no existe.");
        return { playerId: player.id, playerName: player.name };
      });
      if (existing) {
        for (const { playerName, playerId } of resolve(existing)) {
          if (!playerId) selected.push({ playerName });
          else if (!byId.has(playerId)) selected.push({ playerName, playerId });
        }
      }
      return selected;
    },
  };
}
