import { logServerError } from "@/lib/log-server-error";
import { DEFAULT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";
import { normalizeDatabaseError } from "@/services/database/records/shared/database-error";
import { mapRowsToPlayerDirectoryItems } from "@/services/database/players/parse-player-rows";
import type { PlayerDirectoryData } from "@/types/players";

/** Distinguish an empty roster from a failed read for the dashboard. */
export async function getPlayersData(
  readRows: () => Promise<unknown[][]>,
): Promise<PlayerDirectoryData> {
  const cachedAt = new Date().toISOString();

  try {
    const rows = await readRows();
    const players = mapRowsToPlayerDirectoryItems(rows);

    return {
      players,
      emptyState: {
        title: players.length === 0 ? "Sin jugadores cargados" : "Base de jugadores",
        description:
          players.length === 0
            ? "Cargá jugadores para que el calculador pueda calcular cuotas aunque todavía no hayan jugado partidos."
            : "Jugadores administrados desde el ABM de la app.",
      },
      source: {
        provider: "postgresql",
        status: players.length === 0 ? "empty" : "ready",
        message:
          players.length === 0
            ? "PostgreSQL conectado, sin jugadores cargados."
            : "Jugadores obtenidos desde Supabase.",
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      },
    };
  } catch (error) {
    logServerError("player.directory_read_failed", error);
    const serviceError = normalizeDatabaseError(error);

    return {
      players: [],
      emptyState: {
        title: "No se pudieron obtener jugadores",
        description: serviceError.message,
      },
      source: {
        provider: "postgresql",
        status: "error",
        message: serviceError.message,
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      },
    };
  }
}
