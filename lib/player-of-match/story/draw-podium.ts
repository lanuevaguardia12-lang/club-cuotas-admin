import { type PlayerOfMatchResult } from "@/types/player-of-match";
import { type MvpStoryPalette } from "@/lib/player-of-match/story/palette";
import { drawCircularAvatar, getInitials } from "@/lib/player-of-match/story/draw-avatar";
import { drawScorePill } from "@/lib/player-of-match/story/draw-score";
import {
  drawCenteredText,
  drawWrappedCenteredText,
} from "@/lib/player-of-match/story/typography";
import { roundedRect } from "@/lib/player-of-match/story/rounded-rect";

export function drawPodiumPlace(
  context: CanvasRenderingContext2D,
  {
    avatarImage,
    baseHeight,
    baseWidth,
    centerX,
    featured = false,
    name,
    palette,
    place,
    result,
  }: {
    avatarImage?: HTMLImageElement;
    baseHeight: number;
    baseWidth: number;
    centerX: number;
    featured?: boolean;
    name?: string;
    palette: MvpStoryPalette;
    place: 1 | 2 | 3;
    result?: PlayerOfMatchResult;
  },
) {
  const baseBottom = 1660;
  const baseTop = baseBottom - baseHeight;
  const baseLeft = centerX - baseWidth / 2;
  const avatarSize = Math.min(baseWidth - 28, featured ? 286 : 242);
  const avatarY = baseTop - avatarSize / 2 - 126;
  const nameY = baseTop - 82;
  const scoreY = baseTop + (featured ? 134 : place === 3 ? 84 : 104);
  const rankY = baseTop + baseHeight * (featured ? 0.58 : place === 3 ? 0.7 : 0.66);

  drawGlassBase(context, baseLeft, baseTop, baseWidth, baseHeight, featured, palette);
  drawCircularAvatar(context, {
    borderColor: featured ? palette.featuredStroke : palette.baseStroke,
    image: avatarImage,
    initials: getInitials(name ?? ""),
    palette,
    size: avatarSize,
    x: centerX,
    y: avatarY,
  });

  drawWrappedCenteredText(context, name ?? "Sin votos", centerX, nameY, baseWidth + 20, {
    color: palette.nameColor,
    font: `${featured ? "900 38px" : "900 34px"} Arial Black, Impact, sans-serif`,
    lineHeight: featured ? 40 : 36,
    maxLines: 2,
    shadowBlur: 9,
    shadowColor: "rgba(0,0,0,0.44)",
  });

  drawScorePill(
    context,
    centerX,
    scoreY,
    result
      ? `${result.votes} ${result.votes === 1 ? "voto" : "votos"} · ${result.points} pts`
      : "-",
    palette,
  );

  drawCenteredText(context, `#${place}`, centerX, rankY, {
    color: featured ? palette.featuredRankColor : palette.rankColor,
    font: featured
      ? "900 118px Arial Black, Impact, sans-serif"
      : "900 96px Arial Black, Impact, sans-serif",
    shadowBlur: 18,
    shadowColor: featured ? palette.titleShadow : palette.avatarShadow,
  });
}

function drawGlassBase(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  featured: boolean,
  palette: MvpStoryPalette,
) {
  context.save();
  const baseGradient = context.createLinearGradient(x, y, x + width, y + height);
  baseGradient.addColorStop(0, palette.baseStart);
  baseGradient.addColorStop(0.42, palette.baseMiddle);
  baseGradient.addColorStop(1, palette.baseEnd);
  context.fillStyle = baseGradient;
  context.strokeStyle = featured ? palette.featuredStroke : palette.baseStroke;
  context.lineWidth = featured ? 6 : 4;
  roundedRect(context, x, y, width, height, 30);
  context.fill();
  context.stroke();

  context.fillStyle = "rgba(255,255,255,0.12)";
  context.beginPath();
  context.moveTo(x + width * 0.08, y + height * 0.04);
  context.lineTo(x + width * 0.96, y + height * 0.04);
  context.lineTo(x + width * 0.72, y + height * 0.28);
  context.lineTo(x + width * 0.2, y + height * 0.28);
  context.closePath();
  context.fill();

  context.shadowColor = featured ? palette.titleShadow : palette.avatarShadow;
  context.shadowBlur = 28;
  context.strokeStyle = featured ? palette.featuredStroke : palette.baseStroke;
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(x + 24, y + 18);
  context.lineTo(x + width - 24, y + 18);
  context.stroke();
  context.restore();
}
