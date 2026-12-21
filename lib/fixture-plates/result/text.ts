import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawCenteredText, wrapText } from "@/lib/fixture-plates/text";

export function drawPlateMetaText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  {
    background,
    color,
    font,
    maxWidth,
    shadowBlur = 0,
    shadowColor = "transparent",
  }: {
    background: boolean;
    color: string;
    font: string;
    maxWidth: number;
    shadowBlur?: number;
    shadowColor?: string;
  },
) {
  context.save();
  context.font = font;

  if (background) {
    const textWidth = Math.min(maxWidth, context.measureText(text).width);
    const boxWidth = textWidth + 64;
    const boxHeight = 58;

    context.fillStyle = "rgba(22,15,8,0.45)";
    roundedRect(context, x - boxWidth / 2, y - 42, boxWidth, boxHeight, boxHeight / 2);
    context.fill();
  }

  context.restore();

  drawCenteredText(context, text, x, y, {
    color,
    font,
    maxWidth,
    shadowBlur,
    shadowColor,
  });
}

export function drawWrappedCenteredText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  {
    color,
    font,
    lineHeight,
    maxLines,
    shadowBlur = 0,
    shadowColor = "transparent",
    uppercase,
  }: {
    color: string;
    font: string;
    lineHeight: number;
    maxLines: number;
    shadowBlur?: number;
    shadowColor?: string;
    uppercase: boolean;
  },
) {
  context.save();
  context.fillStyle = color;
  context.font = font;
  context.textAlign = "center";
  context.textBaseline = "alphabetic";
  context.shadowBlur = shadowBlur;
  context.shadowColor = shadowColor;

  const lines = wrapText(context, text, maxWidth).slice(0, maxLines);
  lines.forEach((line, index) => {
    context.fillText(uppercase ? line.toUpperCase() : line, x, y + index * lineHeight);
  });
  context.restore();
}
