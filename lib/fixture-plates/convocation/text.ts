import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawCenteredText } from "@/lib/fixture-plates/text";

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
  }: {
    background: boolean;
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

    context.fillStyle = "rgba(22,15,8,0.45)";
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
    uppercase = false,
  }: {
    color: string;
    font: string;
    lineHeight: number;
    maxLines: number;
    uppercase?: boolean;
  },
) {
  const words = (uppercase ? text.toUpperCase() : text).split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  context.save();
  context.font = font;

  words.forEach((word) => {
    const next = current ? `${current} ${word}` : word;

    if (context.measureText(next).width <= maxWidth || !current) {
      current = next;
      return;
    }

    lines.push(current);
    current = word;
  });

  if (current) {
    lines.push(current);
  }

  const visibleLines = lines.slice(0, maxLines);

  if (lines.length > maxLines && visibleLines.length > 0) {
    visibleLines[visibleLines.length - 1] = fitTextWithEllipsis(
      context,
      visibleLines[visibleLines.length - 1],
      maxWidth,
      font,
    );
  }

  context.restore();

  const firstY = y - ((visibleLines.length - 1) * lineHeight) / 2;

  visibleLines.forEach((line, index) => {
    drawCenteredText(context, line, x, firstY + index * lineHeight, {
      color,
      font,
      maxWidth,
      shadowBlur: 16,
      shadowColor: "rgba(0,0,0,0.22)",
    });
  });
}

export function fitTextWithEllipsis(
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  font?: string,
) {
  context.save();

  if (font) {
    context.font = font;
  }

  const ellipsis = "...";

  if (context.measureText(text).width <= maxWidth) {
    context.restore();
    return text;
  }

  let nextText = text;

  while (
    nextText.length > 0 &&
    context.measureText(`${nextText}${ellipsis}`).width > maxWidth
  ) {
    nextText = nextText.slice(0, -1).trim();
  }

  context.restore();

  return nextText ? `${nextText}${ellipsis}` : ellipsis;
}
