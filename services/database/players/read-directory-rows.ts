import "server-only";
import { DirectoryStore } from "@/services/database/directory-store";
import { buildPlayerDirectoryRows } from "@/services/database/players/player-rows";

export async function readPlayerDirectoryRows() {
  const rows = await new DirectoryStore().list("players");
  return buildPlayerDirectoryRows(rows);
}
