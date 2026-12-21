import { type TeamProfile } from "@/types/teams";
import { type LoadedTeamCrest } from "@/lib/fixture-plates/crest";
import { getTeamCrestFit, getTeamCrestDataUrl } from "@/lib/team-profiles";
import { loadImage } from "@/lib/fixture-plates/image";
import { BRAND_LOGO_SRC } from "@/lib/fixture-plates/dimensions";
import { getTeamInitials } from "@/lib/fixture/team";

export async function loadTeamCrestImage(
  teamProfiles: TeamProfile[],
  teamName: string,
): Promise<LoadedTeamCrest> {
  const fit = getTeamCrestFit(teamProfiles, teamName);
  const image = await loadImage(
    getTeamCrestDataUrl(teamProfiles, teamName) || BRAND_LOGO_SRC,
  ).catch(() => undefined);

  return {
    fit,
    image,
    initials: getTeamInitials(teamName),
  };
}
