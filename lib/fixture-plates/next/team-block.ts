import { type LoadedTeamCrest, drawTeamCrest } from "@/lib/fixture-plates/crest";
import { type SharePlatePalette } from "@/lib/fixture-plates/next/palette";
import { getClampedLines } from "@/lib/fixture-plates/text";
import { roundedRect } from "@/lib/fixture-plates/shapes";

export function drawPlateTeamBlock(
  context: CanvasRenderingContext2D,
  {
    compact,
    crest,
    crestSize,
    crestTop,
    label,
    maxWidth,
    nameFontSize,
    palette,
    role,
    roleY,
    x,
    y,
  }: {
    compact: boolean;
    crest: LoadedTeamCrest;
    crestSize: number;
    crestTop: number;
    label: string;
    maxWidth: number;
    nameFontSize: number;
    palette: SharePlatePalette;
    role: string;
    roleY: number;
    x: number;
    y: number;
  },
) {
  drawTeamCrest(context, crest, x - crestSize / 2, crestTop, crestSize);

  const lineHeight = Math.round(nameFontSize * 1.18);
  const lines = getClampedLines(
    context,
    label.toUpperCase(),
    maxWidth,
    2,
    `500 ${nameFontSize}px Arial, sans-serif`,
  );
  const firstLineY = y + (2 - lines.length) * (lineHeight / 2);

  context.save();
  context.textAlign = "center";
  context.fillStyle = palette.teamTextColor;
  context.font = `500 ${nameFontSize}px Arial, sans-serif`;
  lines.forEach((line, index) => {
    context.fillText(line, x, firstLineY + index * lineHeight, maxWidth);
  });

  const roleFont = compact ? "800 26px Arial, sans-serif" : "800 30px Arial, sans-serif";
  const roleHeight = compact ? 40 : 46;
  context.font = roleFont;
  const roleWidth = Math.min(
    maxWidth,
    context.measureText(role).width + (compact ? 30 : 36),
  );
  const roleX = x - roleWidth / 2;

  context.fillStyle = palette.roleBackground;
  context.strokeStyle = palette.roleStroke;
  context.lineWidth = 2;
  roundedRect(context, roleX, roleY, roleWidth, roleHeight, roleHeight / 2);
  context.fill();
  context.stroke();

  context.fillStyle = palette.roleTextColor;
  context.textAlign = "center";
  context.fillText(role, roleX + roleWidth / 2, roleY + (compact ? 28 : 32), roleWidth);
  context.restore();
}
