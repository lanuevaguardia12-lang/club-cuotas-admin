import { type LeagueFixtureMatch } from "@/types/fixture";
import {
  type ResultShareFormat,
  getCanvasSize,
  RESULT_PHOTO_BACKGROUND_SRC,
} from "@/lib/fixture-plates/result/format";
import { type TeamProfile } from "@/types/teams";
import {
  type SharePlatePalette,
  DEFAULT_SHARE_PLATE_PALETTE,
} from "@/lib/fixture-plates/result/palette";
import { getResultView } from "@/lib/fixture-plates/result/result";
import {
  getTeamGoalScorers,
  drawScorersBlock,
} from "@/lib/fixture-plates/result/scorers";
import { loadTeamCrestImage } from "@/lib/fixture-plates/result/crest";
import { drawTeamCrest } from "@/lib/fixture-plates/crest";
import { drawCenteredText } from "@/lib/fixture-plates/text";
import { drawPlateMetaText } from "@/lib/fixture-plates/result/text";
import { formatResultDate } from "@/lib/fixture-plates/result/date";
import { formatCompetition } from "@/lib/fixture-plates/labels";
import { drawScoreboard } from "@/lib/fixture-plates/result/scoreboard";
import { drawSponsorFooter } from "@/lib/plate-sponsors";
import { loadImage } from "@/lib/fixture-plates/result/image";
import { drawBackground } from "@/lib/fixture-plates/result/background";
import { roundedRect } from "@/lib/fixture-plates/shapes";

export async function drawPhotoOverlayMatchResultPlate(
  context: CanvasRenderingContext2D,
  match: LeagueFixtureMatch,
  teamName: string,
  format: ResultShareFormat,
  teamProfiles: TeamProfile[],
  backgroundImageSrc?: string,
  palette: SharePlatePalette = DEFAULT_SHARE_PLATE_PALETTE,
) {
  const { height, width } = getCanvasSize(format);
  const compact = format === "post-photo";
  const result = getResultView(match, teamName, teamProfiles);
  const scorers = getTeamGoalScorers(match, teamName);
  const [clubCrest, localCrest, visitorCrest] = await Promise.all([
    loadTeamCrestImage(teamProfiles, teamName, teamName),
    loadTeamCrestImage(teamProfiles, match.localTeam, teamName),
    loadTeamCrestImage(teamProfiles, match.visitorTeam, teamName),
  ]);

  await drawPhotoOverlayBackground(context, width, height, backgroundImageSrc, palette);

  const logoSize = compact ? 92 : 132;
  drawTeamCrest(
    context,
    clubCrest,
    width / 2 - logoSize / 2,
    compact ? 52 : 104,
    logoSize,
    { framed: false },
  );

  drawCenteredText(context, "RESULTADO FINAL", width / 2, compact ? 190 : 356, {
    color: "#ffffff",
    font: compact
      ? "900 72px Impact, Arial Black, sans-serif"
      : "900 92px Impact, Arial Black, sans-serif",
    maxWidth: width - 130,
    shadowBlur: 26,
    shadowColor: "rgba(0,0,0,0.45)",
  });

  drawPlateMetaText(
    context,
    `${formatResultDate(match.dateIso)} / ${formatCompetition(match)}`,
    width / 2,
    compact ? 268 : 466,
    {
      background: match.competitionKind === "cup",
      color: match.competitionKind === "cup" ? "#fff0b8" : "rgba(255,255,255,0.9)",
      font: compact ? "800 30px Arial, sans-serif" : "800 38px Arial, sans-serif",
      maxWidth: width - 150,
      shadowBlur: 14,
      shadowColor: "rgba(0,0,0,0.35)",
    },
  );

  drawScoreboard(context, {
    compact,
    localCrest,
    palette,
    result,
    visitorCrest,
    width,
    y: compact ? 330 : 650,
  });

  if (scorers.length > 0) {
    drawScorersBlock(context, {
      compact,
      palette,
      scorers,
      width,
      y: compact ? 684 : 1170,
    });
  }

  await drawSponsorFooter(context);
}

async function drawPhotoOverlayBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  backgroundImageSrc?: string,
  palette: SharePlatePalette = DEFAULT_SHARE_PLATE_PALETTE,
) {
  const image = await loadImage(backgroundImageSrc || RESULT_PHOTO_BACKGROUND_SRC).catch(
    () => undefined,
  );

  if (image) {
    context.save();
    context.filter = "saturate(1.12) contrast(1.04)";
    drawCoverImage(context, image, 0, 0, width, height);
    context.restore();
  } else {
    drawBackground(context, width, height, palette);
  }

  const shade = context.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, palette.photoShadeStart);
  shade.addColorStop(0.44, palette.photoShadeMiddle);
  shade.addColorStop(1, palette.photoShadeEnd);
  context.fillStyle = shade;
  context.fillRect(0, 0, width, height);

  const sideShade = context.createLinearGradient(0, 0, width, 0);
  sideShade.addColorStop(0, palette.photoSideEdge);
  sideShade.addColorStop(0.5, palette.photoSideMiddle);
  sideShade.addColorStop(1, palette.photoSideEdge);
  context.fillStyle = sideShade;
  context.fillRect(0, 0, width, height);

  context.save();
  context.strokeStyle = palette.stripeStroke;
  context.lineWidth = 2;
  for (let x = -height; x < width; x += 86) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + height * 0.6, height);
    context.stroke();
  }
  context.restore();

  context.save();
  context.strokeStyle = palette.frameStroke;
  context.lineWidth = 4;
  roundedRect(context, 42, 42, width - 84, height - 84, 46);
  context.stroke();
  context.restore();
}

function drawCoverImage(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const ratio = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * ratio;
  const drawHeight = image.height * ratio;

  context.drawImage(
    image,
    x + (width - drawWidth) / 2,
    y + (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );
}
