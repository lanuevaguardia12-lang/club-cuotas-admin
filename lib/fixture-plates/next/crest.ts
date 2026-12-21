import { type TeamProfile } from "@/types/teams";
import { type LoadedTeamCrest } from "@/lib/fixture-plates/crest";
import {
  getTeamDisplayName,
  getTeamCrestFit,
  getTeamCrestDataUrl,
} from "@/lib/team-profiles";
import { areSameFixtureTeam } from "@/lib/fixture/team-form";
import { BRAND_LOGO_SRC } from "@/lib/fixture-plates/dimensions";
import { getTeamInitials } from "@/lib/fixture/team";
import { loadImage } from "@/lib/fixture-plates/image";

export async function loadTeamCrestImage(
  teamProfiles: TeamProfile[],
  teamName: string,
  clubTeamName: string,
): Promise<LoadedTeamCrest> {
  const displayName = getTeamDisplayName(teamProfiles, teamName);
  const fit = getTeamCrestFit(teamProfiles, teamName);
  const crestSource =
    getTeamCrestDataUrl(teamProfiles, teamName) ||
    (areSameFixtureTeam(teamName, clubTeamName) ? BRAND_LOGO_SRC : "");

  if (!crestSource) {
    return {
      fit,
      initials: getTeamInitials(displayName),
    };
  }

  const image = await loadImage(crestSource).catch(() => undefined);

  return {
    fit,
    image,
    initials: getTeamInitials(displayName),
  };
}
