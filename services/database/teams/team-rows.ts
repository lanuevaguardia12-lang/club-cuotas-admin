import { normalizeHeader } from "@/services/database/record-fields";
import type { TeamProfile } from "@/types/teams";

// The first alias is the canonical column. Keep the historical export order.
export const teamColumns = {
  id: ["id", "equipo_id", "team_id"],
  name: ["nombre", "name", "equipo", "team", "team_name", "nombre_equipo"],
  shortName: ["nombre_corto", "short_name", "alias", "display_name", "nombre_placa"],
  crestDataUrl: ["escudo", "crest", "logo", "shield", "foto"],
  crestZoom: ["escudo_zoom", "crest_zoom", "logo_zoom", "zoom"],
  crestOffsetX: [
    "escudo_x",
    "escudo_offset_x",
    "crest_x",
    "crest_offset_x",
    "logo_x",
    "logo_offset_x",
  ],
  crestOffsetY: [
    "escudo_y",
    "escudo_offset_y",
    "crest_y",
    "crest_offset_y",
    "logo_y",
    "logo_offset_y",
  ],
  updatedAt: ["actualizado_en", "updated_at", "updated", "modificado"],
} satisfies Record<keyof TeamProfile, string[]>;
type Column = keyof TeamProfile;
const columns = Object.keys(teamColumns) as Column[];
export const teamProfileHeaders = columns.map((key) => teamColumns[key][0]);
const byHeader = new Map<string, Column>();
for (const key of columns) for (const alias of teamColumns[key]) byHeader.set(alias, key);

/** Preserve both historical column aliases and the canonical database format. */
export function buildTeamProfileWritableRow(headers: string[], team: TeamProfile) {
  const cell = (key: Column) => String(team[key] ?? "");
  if (headers === teamProfileHeaders) return columns.map(cell);
  return headers.map((header) => {
    const key = byHeader.get(normalizeHeader(header));
    return key ? cell(key) : "";
  });
}
