import { wrapText } from "@/lib/fixture-plates/text";

function getTeamNameFontSize(label: string, baseSize: number) {
  const length = label.replace(/\s+/g, "").length;

  if (length > 34) {
    return baseSize - 12;
  }

  if (length > 28) {
    return baseSize - 8;
  }

  if (length > 20) {
    return baseSize - 4;
  }

  return baseSize;
}

function getFittedTeamNameFontSize(
  context: CanvasRenderingContext2D,
  label: string,
  baseSize: number,
  maxWidth: number,
  minSize: number,
) {
  let fontSize = getTeamNameFontSize(label, baseSize);
  const longestWord = label
    .toUpperCase()
    .split(/\s+/)
    .filter(Boolean)
    .sort((left, right) => right.length - left.length)[0];

  if (!longestWord) {
    return fontSize;
  }

  context.save();

  while (fontSize > minSize) {
    context.font = `900 ${fontSize}px Arial Black, sans-serif`;

    if (context.measureText(longestWord).width <= maxWidth) {
      break;
    }

    fontSize -= 2;
  }

  context.restore();

  return fontSize;
}

export function getSharedTeamNameFontSize(
  context: CanvasRenderingContext2D,
  labels: string[],
  baseSize: number,
  maxWidth: number,
  minSize: number,
) {
  let fontSize = Math.min(
    ...labels.map((label) =>
      getFittedTeamNameFontSize(context, label, baseSize, maxWidth, minSize),
    ),
  );

  context.save();

  while (fontSize > minSize) {
    context.font = `900 ${fontSize}px Arial Black, sans-serif`;

    const everyLabelFits = labels.every(
      (label) => wrapText(context, label.toUpperCase(), maxWidth).length <= 2,
    );

    if (everyLabelFits) {
      break;
    }

    fontSize -= 2;
  }

  context.restore();

  return fontSize;
}
