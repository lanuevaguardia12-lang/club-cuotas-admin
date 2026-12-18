import { drawSponsorFooter } from "@/lib/plate-sponsors";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { type TeamProfile } from "@/types/teams";
import { getMvpStoryPalette } from "@/lib/player-of-match/story/palette";
import { STORY_WIDTH, APP_TEAM_NAME } from "@/lib/player-of-match/story/dimensions";
import { drawBackground } from "@/lib/player-of-match/story/draw-background";
import { drawPodiumPlace } from "@/lib/player-of-match/story/draw-podium";
import {
  loadTeamCrestImage,
  drawTeamCrest,
} from "@/lib/player-of-match/story/team-crest";
import { drawCenteredText } from "@/lib/player-of-match/story/typography";
import {
  getOrderedPodium,
  formatStoryDate,
  formatCompetition,
} from "@/lib/player-of-match/story/story-labels";
import {
  loadImage,
  isSafeCanvasImageSource,
} from "@/lib/player-of-match/story/load-image";

export async function drawMvpStory(
  context: CanvasRenderingContext2D,
  match: PlayerOfMatchMatch,
  teamProfiles: TeamProfile[],
) {
  const palette = getMvpStoryPalette(match.sourceType);
  const logo = await loadTeamCrestImage(teamProfiles, APP_TEAM_NAME);
  const orderedPodium = getOrderedPodium(match.results);
  const podiumImages = await Promise.all(
    orderedPodium.map((entry) =>
      entry?.photoDataUrl && isSafeCanvasImageSource(entry.photoDataUrl)
        ? loadImage(entry.photoDataUrl).catch(() => undefined)
        : Promise.resolve(undefined),
    ),
  );

  drawBackground(context, palette);

  drawTeamCrest(context, logo, STORY_WIDTH / 2 - 82, 88, 164, { framed: false });

  drawCenteredText(context, "MVP DEL PARTIDO", STORY_WIDTH / 2, 346, {
    color: palette.titleColor,
    font: "900 94px Impact, Arial Black, sans-serif",
    shadowBlur: 24,
    shadowColor: palette.titleShadow,
  });
  drawCenteredText(
    context,
    `${formatStoryDate(match.date)} / ${formatCompetition(match)}`,
    STORY_WIDTH / 2,
    448,
    {
      color: palette.metaColor,
      font: "800 40px Arial, sans-serif",
      letterSpacing: 0,
    },
  );
  drawCenteredText(context, `VS ${match.rival.toUpperCase()}`, STORY_WIDTH / 2, 528, {
    color: palette.rivalColor,
    font: "900 52px Arial Black, Impact, sans-serif",
    maxWidth: 900,
    shadowBlur: 18,
    shadowColor: palette.titleShadow,
  });

  drawPodiumPlace(context, {
    avatarImage: podiumImages[1],
    baseHeight: 420,
    baseWidth: 270,
    centerX: 225,
    name: orderedPodium[1]?.playerName,
    palette,
    place: 2,
    result: orderedPodium[1],
  });
  drawPodiumPlace(context, {
    avatarImage: podiumImages[0],
    baseHeight: 565,
    baseWidth: 315,
    centerX: 540,
    featured: true,
    name: orderedPodium[0]?.playerName,
    palette,
    place: 1,
    result: orderedPodium[0],
  });
  drawPodiumPlace(context, {
    avatarImage: podiumImages[2],
    baseHeight: 350,
    baseWidth: 250,
    centerX: 855,
    name: orderedPodium[2]?.playerName,
    palette,
    place: 3,
    result: orderedPodium[2],
  });

  await drawSponsorFooter(context, palette.footerColor);
}
