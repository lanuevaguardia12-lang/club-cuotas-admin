import {
  DEFAULT_TEAM_CREST_FIT,
  createTeamProfileId,
  getDefaultTeamShortName,
  normalizeTeamProfileKey,
} from "@/lib/team-profiles";
import type { TeamProfile } from "@/types/teams";

export interface TeamListItem extends TeamProfile {
  detected: boolean;
}

/** Prefer manually saved badges and short names over detected defaults. */
export function mergeTeamProfiles(
  teamProfiles: TeamProfile[],
  detectedTeamNames: string[],
): TeamListItem[] {
  const detectedKeys = new Set(detectedTeamNames.map(normalizeTeamProfileKey));
  const teamsByKey = new Map<string, TeamListItem>();

  teamProfiles.forEach((team) => {
    const key = normalizeTeamProfileKey(team.name);
    teamsByKey.set(key, {
      ...team,
      detected: detectedKeys.has(key),
    });
  });

  detectedTeamNames.forEach((name) => {
    const key = normalizeTeamProfileKey(name);

    if (!key || teamsByKey.has(key)) {
      return;
    }

    teamsByKey.set(key, {
      crestDataUrl: "",
      crestOffsetX: DEFAULT_TEAM_CREST_FIT.offsetX,
      crestOffsetY: DEFAULT_TEAM_CREST_FIT.offsetY,
      crestZoom: DEFAULT_TEAM_CREST_FIT.zoom,
      detected: true,
      id: createTeamProfileId(name),
      name,
      shortName: getDefaultTeamShortName(name),
      updatedAt: "",
    });
  });

  return [...teamsByKey.values()].sort((left, right) =>
    left.name.localeCompare(right.name, "es"),
  );
}
