import { DirectoryStore } from "@/services/database/directory-store";
import { invalidatePlayersCache } from "@/services/database/records/shared/cache";
import { normalizePlayerInput } from "@/services/database/players/normalize-player-input";
import type { UpsertPlayerInput } from "@/types/players";

/** Resolve the existing player inside the same transaction as the write. */
export async function upsertPlayer(input: UpsertPlayerInput): Promise<void> {
  const name = input.name.trim().toLowerCase();
  await new DirectoryStore().mutate("players", (players) => {
    const existing =
      players.find((p) => p.id === input.id) ??
      (!input.id ? players.find((p) => p.name.toLowerCase() === name) : undefined);
    return normalizePlayerInput(
      input,
      new Set(players.map((p) => p.id)),
      new Date().toISOString(),
      input.id || existing?.id,
      existing,
    );
  });
  invalidatePlayersCache();
}
