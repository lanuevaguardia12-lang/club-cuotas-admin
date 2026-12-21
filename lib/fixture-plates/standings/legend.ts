import { type StandingClassificationStyle } from "@/lib/standings-classification";
import { roundedRect } from "@/lib/fixture-plates/shapes";

interface StandingsLegendItem {
  style: StandingClassificationStyle;
  width: number;
}

export function getStandingsLegendRows(
  context: CanvasRenderingContext2D,
  classifications: StandingClassificationStyle[],
  compact: boolean,
  tableWidth: number,
): StandingsLegendItem[][] {
  const gap = compact ? 14 : 18;
  const horizontalPadding = compact ? 18 : 22;
  const swatchSize = compact ? 18 : 22;
  const rows: StandingsLegendItem[][] = [];
  let row: StandingsLegendItem[] = [];
  let rowWidth = 0;

  context.save();
  context.font = compact ? "900 20px Arial, sans-serif" : "900 24px Arial, sans-serif";

  classifications.forEach((style) => {
    const width =
      Math.ceil(context.measureText(style.label).width) +
      horizontalPadding * 2 +
      swatchSize +
      12;

    if (row.length > 0 && rowWidth + gap + width > tableWidth) {
      rows.push(row);
      row = [];
      rowWidth = 0;
    }

    rowWidth += (row.length > 0 ? gap : 0) + width;
    row.push({ style, width });
  });

  if (row.length > 0) rows.push(row);
  context.restore();
  return rows;
}

export function drawStandingsLegend(
  context: CanvasRenderingContext2D,
  {
    compact,
    legendRows,
    tableWidth,
    tableX,
    y,
  }: {
    compact: boolean;
    legendRows: StandingsLegendItem[][];
    tableWidth: number;
    tableX: number;
    y: number;
  },
) {
  const gap = compact ? 14 : 18;
  const pillHeight = compact ? 42 : 48;
  const swatchSize = compact ? 18 : 22;
  const horizontalPadding = compact ? 18 : 22;
  const font = compact ? "900 20px Arial, sans-serif" : "900 24px Arial, sans-serif";
  const rowGap = compact ? 12 : 14;

  context.save();
  context.font = font;

  legendRows.forEach((row, rowIndex) => {
    const totalWidth =
      row.reduce((total, item) => total + item.width, 0) +
      gap * Math.max(row.length - 1, 0);
    let x = tableX + Math.max((tableWidth - totalWidth) / 2, 0);
    const rowY = y + rowIndex * (pillHeight + rowGap);

    row.forEach(({ style: item, width }) => {
      context.fillStyle = item.legendFill;
      context.strokeStyle = "rgba(255,255,255,0.26)";
      context.lineWidth = 2;
      roundedRect(context, x, rowY, width, pillHeight, 14);
      context.fill();
      context.stroke();

      context.fillStyle = item.badgeFill;
      roundedRect(
        context,
        x + horizontalPadding,
        rowY + (pillHeight - swatchSize) / 2,
        swatchSize,
        swatchSize,
        5,
      );
      context.fill();

      context.fillStyle = item.legendText;
      context.font = font;
      context.textAlign = "left";
      context.textBaseline = "middle";
      context.fillText(
        item.label,
        x + horizontalPadding + swatchSize + 12,
        rowY + pillHeight / 2 + 1,
      );

      x += width + gap;
    });
  });

  context.restore();
}
