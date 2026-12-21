import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawCenteredText } from "@/lib/fixture-plates/text";

export function drawPlateMetaText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  {
    background,
    backgroundColor,
    color,
    font,
    maxWidth,
  }: {
    background: boolean;
    backgroundColor: string;
    color: string;
    font: string;
    maxWidth: number;
  },
) {
  context.save();
  context.font = font;

  if (background) {
    const textWidth = Math.min(maxWidth, context.measureText(text).width);
    const boxWidth = textWidth + 64;
    const boxHeight = 58;

    context.fillStyle = backgroundColor;
    roundedRect(context, x - boxWidth / 2, y - 42, boxWidth, boxHeight, boxHeight / 2);
    context.fill();
  }

  context.restore();

  drawCenteredText(context, text, x, y, {
    color,
    font,
    maxWidth,
  });
}

export function drawMiddleText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  {
    color,
    font,
    maxWidth,
    shadowBlur = 0,
    shadowColor = "transparent",
  }: {
    color: string;
    font: string;
    maxWidth?: number;
    shadowBlur?: number;
    shadowColor?: string;
  },
) {
  context.save();
  context.fillStyle = color;
  context.font = font;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.shadowBlur = shadowBlur;
  context.shadowColor = shadowColor;
  context.fillText(text, x, y, maxWidth);
  context.restore();
}
