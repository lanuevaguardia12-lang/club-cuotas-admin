import { DirectoryStore } from "@/services/database/directory-store";
import { invalidatePlayersCache } from "@/services/database/records/shared/cache";

/** Invalidate dependent views only once the delete commits. */
export async function deletePlayer(playerId: string): Promise<void> {
  await new DirectoryStore().deletePlayer(playerId);
  invalidatePlayersCache();
}
