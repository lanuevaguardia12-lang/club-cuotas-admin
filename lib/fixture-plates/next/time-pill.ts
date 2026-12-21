import { type SharePlatePalette } from "@/lib/fixture-plates/next/palette";
import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawCenteredText } from "@/lib/fixture-plates/text";

export function drawTimePill(
  context: CanvasRenderingContext2D,
  {
    compact,
    palette,
    time,
    width,
    y,
  }: {
    compact: boolean;
    palette: SharePlatePalette;
    time: string;
    width: number;
    y: number;
  },
) {
  const pillWidth = compact ? 380 : 430;
  const pillHeight = compact ? 68 : 78;
  const x = width / 2 - pillWidth / 2;

  context.save();
  context.fillStyle = palette.pillBackground;
  context.strokeStyle = palette.accentBorder;
  context.lineWidth = 3;
  roundedRect(context, x, y, pillWidth, pillHeight, pillHeight / 2);
  context.fill();
  context.stroke();
  context.restore();

  drawCenteredText(
    context,
    formatMatchTimeForPlate(time),
    width / 2,
    y + (compact ? 45 : 52),
    {
      color: palette.timeTextColor,
      font: compact
        ? "900 34px Arial Black, sans-serif"
        : "900 40px Arial Black, sans-serif",
      letterSpacing: 2,
    },
  );
}

function formatMatchTimeForPlate(time: string) {
  const trimmed = time.trim();

  if (!trimmed || /confirmar/i.test(trimmed)) {
    return "Horario a confirmar";
  }

  return `${trimmed.replace(/\s*(?:h|hs|hrs)\.?$/i, "").trim()} HS`;
}
