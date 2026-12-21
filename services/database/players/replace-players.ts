import { DirectoryStore } from "@/services/database/directory-store";
import { invalidatePlayersCache } from "@/services/database/records/shared/cache";
import { normalizePlayerInput } from "@/services/database/players/normalize-player-input";
import type { UpsertPlayerInput } from "@/types/players";

/** Restore one roster atomically, then expire each affected cache tag once. */
export async function replacePlayers(players: UpsertPlayerInput[]): Promise<void> {
  const now = new Date().toISOString();
  const ids = new Set<string>();
  const normalized = players.map((p) => {
    const player = normalizePlayerInput({ ...p, status: "active" }, ids, now);
    ids.add(player.id);
    return player;
  });
  await new DirectoryStore().replacePlayers(normalized);
  invalidatePlayersCache();
}
