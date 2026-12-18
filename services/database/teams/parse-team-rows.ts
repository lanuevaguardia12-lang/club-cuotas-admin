import { sanitizeProfilePhotoDataUrl } from "@/lib/profile-photo";
import {
  createTeamProfileId,
  getDefaultTeamShortName,
  normalizeTeamCrestFit,
  sanitizeTeamShortName,
} from "@/lib/team-profiles";
import { pick, pickNumber, rowsToRecords } from "@/services/database/record-fields";
import { parseDateTime } from "@/services/database/record-dates";
import { teamColumns as fields } from "@/services/database/teams/team-rows";
import type { TeamProfile } from "@/types/teams";

/** Read saved profiles and old imports using the same column definitions. */
export function mapRowsToTeamProfiles(rows: unknown[][]): TeamProfile[] {
  return rowsToRecords(rows)
    .flatMap((record, index): TeamProfile[] => {
      const name = pick(record, fields.name);
      if (!name) return [];
      const fit = normalizeTeamCrestFit({
        offsetX: pickNumber(record, fields.crestOffsetX),
        offsetY: pickNumber(record, fields.crestOffsetY),
        zoom: pickNumber(record, fields.crestZoom),
      });
      return [
        {
          id:
            pick(record, fields.id) || createTeamProfileId(name) || "team-" + (index + 1),
          name,
          shortName:
            sanitizeTeamShortName(pick(record, fields.shortName)) ||
            getDefaultTeamShortName(name),
          crestDataUrl: sanitizeProfilePhotoDataUrl(pick(record, fields.crestDataUrl)),
          crestOffsetX: fit.offsetX,
          crestOffsetY: fit.offsetY,
          crestZoom: fit.zoom,
          updatedAt: parseDateTime(pick(record, fields.updatedAt)) ?? "",
        },
      ];
    })
    .sort((left, right) => left.name.localeCompare(right.name, "es"));
}
