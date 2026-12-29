import "server-only";
import type { AuthUser } from "@/types/auth";
import {
  buildPlayerLookupKeys,
  playerMatchesLookup,
  lookupSetsIntersect,
} from "@/services/database/players/identity";
import {
  mapRowsToPlayers,
  mapRowsToPlayerDirectoryItems,
} from "@/services/database/players/parse-player-rows";
import { readPlayerDirectoryRows } from "@/services/database/players/read-directory-rows";

/** Resuelve el vínculo por identificador o por los datos históricos de la ficha. */
export async function findPlayerRecordForUser(user: AuthUser) {
  const lookupKeys = buildPlayerLookupKeys(user.playerId, user.id, user.name);
  const players = mapRowsToPlayers(await readPlayerDirectoryRows());

  return players.find((player) => playerMatchesLookup(player, lookupKeys)) ?? null;
}

export async function findPlayerDirectoryItemForUser(user: AuthUser) {
  const lookupKeys = buildPlayerLookupKeys(user.playerId, user.id, user.name);
  const players = mapRowsToPlayerDirectoryItems(await readPlayerDirectoryRows());

  return (
    players.find((player) =>
      lookupSetsIntersect(
        buildPlayerLookupKeys(player.id, player.name, player.email, player.phone),
        lookupKeys,
      ),
    ) ?? null
  );
}
