import { wrapText } from "@/lib/fixture-plates/text";

function getTeamNameFontSize(label: string, baseSize: number) {
  const length = label.replace(/\s+/g, "").length;

  if (length > 32) {
    return baseSize - 6;
  }

  if (length > 24) {
    return baseSize - 4;
  }

  return baseSize;
}

export function getFittedVersusTeamNameFontSize(
  context: CanvasRenderingContext2D,
  label: string,
  baseSize: number,
  maxWidth: number,
  minSize: number,
) {
  let fontSize = getTeamNameFontSize(label, baseSize);

  context.save();

  while (fontSize > minSize) {
    context.font = `600 ${fontSize}px Arial, sans-serif`;

    const longestWord =
      label
        .toUpperCase()
        .split(/\s+/)
        .filter(Boolean)
        .sort((left, right) => right.length - left.length)[0] ?? "";
    const wordFits = !longestWord || context.measureText(longestWord).width <= maxWidth;
    const labelFits = wrapText(context, label.toUpperCase(), maxWidth).length <= 2;

    if (wordFits && labelFits) {
      break;
    }

    fontSize -= 1;
  }

  context.restore();

  return fontSize;
}
