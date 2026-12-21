import { logServerError } from "@/lib/log-server-error";
import { DirectoryStore } from "@/services/database/directory-store";
import { DEFAULT_CACHE_TTL_SECONDS } from "@/services/database/records/shared/cache";
import { normalizeDatabaseError } from "@/services/database/records/shared/database-error";
import { mapRowsToTeamProfiles } from "@/services/database/teams/parse-team-rows";
import {
  teamProfileHeaders,
  buildTeamProfileWritableRow,
} from "@/services/database/teams/team-rows";
import type { TeamsData } from "@/types/teams";

/** Report an empty directory separately from a failed database read. */
export async function getTeamsData(): Promise<TeamsData> {
  const cachedAt = new Date().toISOString();

  try {
    const records = await new DirectoryStore().list("teams");
    const rows = [
      teamProfileHeaders,
      ...records.map((team) => buildTeamProfileWritableRow(teamProfileHeaders, team)),
    ];
    const teams = mapRowsToTeamProfiles(rows);

    return {
      teams,
      emptyState: {
        title: teams.length === 0 ? "Sin equipos cargados" : "Equipos",
        description:
          teams.length === 0
            ? "Cargá nombres cortos y escudos para mejorar las placas y cards del fixture."
            : "Equipos administrados desde la app.",
      },
      source: {
        provider: "postgresql",
        status: teams.length === 0 ? "empty" : "ready",
        message:
          teams.length === 0
            ? "PostgreSQL conectado, sin equipos cargados."
            : "Equipos obtenidos desde Supabase.",
        cachedAt,
        revalidateSeconds: DEFAULT_CACHE_TTL_SECONDS,
      },
    };
  } catch (error) {
    logServerError("team.directory_read_failed", error);
    const serviceError = normalizeDatabaseError(error);

    return {
      teams: [],
      emptyState: {
        title: "No se pudieron obtener equipos",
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
