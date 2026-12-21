import { type RankingShareRow } from "@/lib/fixture-plates/ranking/rows";
import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawTableText, fitTextWithEllipsis } from "@/lib/fixture-plates/text";

export function drawRankingTable(
  context: CanvasRenderingContext2D,
  {
    height,
    primaryLabel,
    rows,
    secondaryLabel,
    tableWidth,
    tableX,
    tableY,
    valueLabel,
  }: {
    height: number;
    primaryLabel: string;
    rows: RankingShareRow[];
    secondaryLabel?: string;
    tableWidth: number;
    tableX: number;
    tableY: number;
    valueLabel: string;
  },
) {
  const headerHeight = 58;
  const rowHeight = Math.max(
    56,
    Math.min(82, Math.floor((height - headerHeight - 20) / Math.max(rows.length, 1))),
  );
  const tableHeight = headerHeight + rows.length * rowHeight + 18;
  const columns = buildColumns(tableX, tableWidth, Boolean(secondaryLabel));

  context.save();
  const gradient = context.createLinearGradient(
    tableX,
    tableY,
    tableX + tableWidth,
    tableY + tableHeight,
  );
  gradient.addColorStop(0, "rgba(255,255,255,0.18)");
  gradient.addColorStop(0.5, "rgba(0,148,220,0.2)");
  gradient.addColorStop(1, "rgba(255,255,255,0.08)");
  context.fillStyle = gradient;
  context.strokeStyle = "rgba(102,220,255,0.5)";
  context.lineWidth = 4;
  roundedRect(context, tableX, tableY, tableWidth, tableHeight, 34);
  context.fill();
  context.stroke();
  context.restore();

  context.save();
  context.fillStyle = "rgba(2,9,22,0.5)";
  roundedRect(context, tableX + 16, tableY + 16, tableWidth - 32, headerHeight, 18);
  context.fill();
  context.restore();

  drawTableText(context, "#", columns.position.x, tableY + 53, {
    align: "center",
    color: "rgba(255,255,255,0.72)",
    font: "900 22px Arial, sans-serif",
    maxWidth: columns.position.width,
  });
  drawTableText(context, primaryLabel, columns.primary.x, tableY + 53, {
    align: "left",
    color: "rgba(255,255,255,0.72)",
    font: "900 22px Arial, sans-serif",
    maxWidth: columns.primary.width,
  });

  if (secondaryLabel && columns.secondary) {
    drawTableText(context, secondaryLabel, columns.secondary.x, tableY + 53, {
      align: "left",
      color: "rgba(255,255,255,0.72)",
      font: "900 22px Arial, sans-serif",
      maxWidth: columns.secondary.width,
    });
  }

  drawTableText(context, valueLabel, columns.value.x, tableY + 53, {
    align: "center",
    color: "rgba(255,255,255,0.72)",
    font: "900 22px Arial, sans-serif",
    maxWidth: columns.value.width,
  });

  rows.forEach((row, index) => {
    const y = tableY + headerHeight + 18 + index * rowHeight;

    context.save();
    if (row.highlight) {
      context.fillStyle = "rgba(244,206,15,0.18)";
      context.strokeStyle = "#f4ce0f";
      context.lineWidth = 4;
      roundedRect(context, tableX + 16, y, tableWidth - 32, rowHeight - 6, 16);
      context.fill();
      context.stroke();
    } else if (index % 2 === 0) {
      context.fillStyle = "rgba(255,255,255,0.08)";
      roundedRect(context, tableX + 16, y, tableWidth - 32, rowHeight - 6, 16);
      context.fill();
    }
    context.restore();

    drawRankingPosition(
      context,
      row.position,
      columns.position.x,
      y + rowHeight / 2 - 3,
      {
        highlight: Boolean(row.highlight),
      },
    );
    drawTableText(
      context,
      fitTextWithEllipsis(context, row.primary, columns.primary.width),
      columns.primary.x,
      y + rowHeight / 2 + 8,
      {
        align: "left",
        color: "#ffffff",
        font: row.highlight ? "900 26px Arial, sans-serif" : "800 25px Arial, sans-serif",
        maxWidth: columns.primary.width,
      },
    );

    if (columns.secondary) {
      drawTableText(
        context,
        fitTextWithEllipsis(context, row.secondary ?? "-", columns.secondary.width),
        columns.secondary.x,
        y + rowHeight / 2 + 8,
        {
          align: "left",
          color: row.highlight ? "#f4ce0f" : "rgba(255,255,255,0.88)",
          font: "800 23px Arial, sans-serif",
          maxWidth: columns.secondary.width,
        },
      );
    }

    drawTableText(context, String(row.value), columns.value.x, y + rowHeight / 2 + 9, {
      align: "center",
      color: row.highlight ? "#f4ce0f" : "#ffffff",
      font: "900 30px Arial Black, sans-serif",
      maxWidth: columns.value.width,
    });
  });
}

function buildColumns(tableX: number, tableWidth: number, hasSecondary: boolean) {
  const contentX = tableX + 34;
  const contentWidth = tableWidth - 68;
  const positionWidth = 56;
  const valueWidth = 94;
  const gap = 22;
  const remainingWidth = contentWidth - positionWidth - valueWidth - gap * 2;
  const secondaryWidth = hasSecondary ? Math.max(210, remainingWidth * 0.34) : 0;
  const primaryWidth = remainingWidth - secondaryWidth;
  const primaryX = contentX + positionWidth + gap;
  const secondaryX = primaryX + primaryWidth + gap;

  return {
    position: {
      width: positionWidth,
      x: contentX + positionWidth / 2,
    },
    primary: {
      width: primaryWidth,
      x: primaryX,
    },
    secondary: hasSecondary
      ? {
          width: secondaryWidth,
          x: secondaryX,
        }
      : undefined,
    value: {
      width: valueWidth,
      x: contentX + contentWidth - valueWidth / 2,
    },
  };
}

function drawRankingPosition(
  context: CanvasRenderingContext2D,
  position: number,
  x: number,
  centerY: number,
  { highlight }: { highlight: boolean },
) {
  const size = 38;

  context.save();
  context.fillStyle = highlight ? "#f4ce0f" : "rgba(255,255,255,0.12)";
  context.strokeStyle = highlight ? "#f4ce0f" : "rgba(255,255,255,0.16)";
  context.lineWidth = highlight ? 4 : 2;
  roundedRect(context, x - size / 2, centerY - size / 2, size, size, 10);
  context.fill();
  context.stroke();
  context.fillStyle = highlight ? "#012f77" : "#ffffff";
  context.font = "900 21px Arial Black, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(position), x, centerY + 1, size - 6);
  context.restore();
}
