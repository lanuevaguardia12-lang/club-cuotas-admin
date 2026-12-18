import { sanitizeProfilePhotoDataUrl } from "@/lib/profile-photo";
import {
  createTeamProfileId,
  getDefaultTeamShortName,
  normalizeTeamCrestFit,
  sanitizeTeamShortName,
} from "@/lib/team-profiles";
import type { TeamProfile, UpsertTeamProfileInput } from "@/types/teams";

/** Keep omitted crest settings on partial edits and allow explicit removal. */
export function normalizeTeamProfileInput(
  input: UpsertTeamProfileInput,
  now: string,
  targetId?: string,
  existing?: TeamProfile,
): TeamProfile {
  const name = input.name.trim();
  const id = targetId || input.id?.trim() || createTeamProfileId(name) || "equipo";
  const shortName =
    sanitizeTeamShortName(input.shortName ?? "") ||
    existing?.shortName ||
    getDefaultTeamShortName(name);
  const crestFit = normalizeTeamCrestFit({
    offsetX: input.crestOffsetX ?? existing?.crestOffsetX,
    offsetY: input.crestOffsetY ?? existing?.crestOffsetY,
    zoom: input.crestZoom ?? existing?.crestZoom,
  });

  return {
    id,
    name,
    shortName,
    crestDataUrl:
      input.crestDataUrl === undefined
        ? (existing?.crestDataUrl ?? "")
        : sanitizeProfilePhotoDataUrl(input.crestDataUrl),
    crestOffsetX: crestFit.offsetX,
    crestOffsetY: crestFit.offsetY,
    crestZoom: crestFit.zoom,
    updatedAt: now,
  };
}
