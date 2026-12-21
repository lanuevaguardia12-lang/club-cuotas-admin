import { type LeagueStandingRow } from "@/types/fixture";
import {
  type StandingClassificationStyle,
  getStandingClassificationStyle,
} from "@/lib/standings-classification";
import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawTableText, fitTextWithEllipsis } from "@/lib/fixture-plates/text";
import { areSameTeam } from "@/lib/fixture-plates/standings/team";

export function drawStandingsTable(
  context: CanvasRenderingContext2D,
  {
    height,
    rows,
    classifications,
    tableX,
    tableY,
    tableWidth,
    teamName,
  }: {
    height: number;
    rows: LeagueStandingRow[];
    classifications: StandingClassificationStyle[];
    tableX: number;
    tableY: number;
    tableWidth: number;
    teamName: string;
  },
) {
  const headerHeight = 58;
  const rowHeight = Math.max(
    28,
    Math.min(64, Math.floor((height - headerHeight - 20) / Math.max(rows.length, 1))),
  );
  const tableHeight = headerHeight + rows.length * rowHeight + 18;

  // Fit the full table above the legend even for divisions with many teams.
  context.save();
  context.translate(0, tableY);
  context.scale(1, Math.min(1, height / tableHeight));
  context.translate(0, -tableY);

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

  const columns = buildColumns(tableX, tableWidth);

  context.save();
  context.fillStyle = "rgba(2,9,22,0.5)";
  roundedRect(context, tableX + 16, tableY + 16, tableWidth - 32, headerHeight, 18);
  context.fill();
  context.restore();

  columns.forEach((column) => {
    drawTableText(context, column.label, column.x, tableY + 53, {
      align: column.align,
      color: "rgba(255,255,255,0.72)",
      font: "900 22px Arial, sans-serif",
      maxWidth: column.width,
    });
  });

  rows.forEach((row, index) => {
    const y = tableY + headerHeight + 18 + index * rowHeight;
    const isClub = row.isClub || areSameTeam(row.teamName, teamName);
    const classification = getStandingClassificationStyle(row.position, classifications);

    context.save();

    if (classification) {
      context.fillStyle = classification.rowFill;
      context.strokeStyle = classification.rowStroke;
      context.lineWidth = 2;
      roundedRect(context, tableX + 16, y, tableWidth - 32, rowHeight - 6, 16);
      context.fill();
      context.stroke();
    } else if (isClub) {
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

    if (isClub) {
      context.strokeStyle = "#f4ce0f";
      context.lineWidth = 4;
      roundedRect(context, tableX + 16, y, tableWidth - 32, rowHeight - 6, 16);
      context.stroke();
    }

    context.restore();

    drawPositionBadge(context, row.position, columns[0].x, y + rowHeight / 2 - 3, {
      classification,
      isClub,
      size: Math.min(38, rowHeight - 8),
    });
    drawTableText(
      context,
      fitTextWithEllipsis(context, row.teamName, columns[1].width),
      columns[1].x,
      y + rowHeight / 2 + 8,
      {
        align: "left",
        color: "#ffffff",
        font: isClub ? "900 27px Arial, sans-serif" : "800 25px Arial, sans-serif",
        maxWidth: columns[1].width,
      },
    );
    drawTableText(context, String(row.points), columns[2].x, y + rowHeight / 2 + 8, {
      align: "center",
      color: isClub ? "#f4ce0f" : "#ffffff",
      font: "900 28px Arial Black, sans-serif",
      maxWidth: columns[2].width,
    });
    drawStatCell(context, String(row.played), columns[3], y, rowHeight);
    drawStatCell(context, String(row.won), columns[4], y, rowHeight);
    drawStatCell(context, String(row.drawn), columns[5], y, rowHeight);
    drawStatCell(context, String(row.lost), columns[6], y, rowHeight);
    drawStatCell(
      context,
      row.goalDifference > 0 ? `+${row.goalDifference}` : String(row.goalDifference),
      columns[7],
      y,
      rowHeight,
    );
  });
  context.restore();
}

function buildColumns(tableX: number, tableWidth: number) {
  const contentX = tableX + 34;
  const contentWidth = tableWidth - 68;
  const statWidth = 56;
  const positionWidth = 56;
  const pointsWidth = 70;
  const teamWidth = contentWidth - positionWidth - pointsWidth - statWidth * 5 - 16;
  const statsStart = contentX + positionWidth + teamWidth + pointsWidth + 16;

  return [
    { align: "center" as const, label: "#", width: positionWidth, x: contentX + 28 },
    {
      align: "left" as const,
      label: "Equipo",
      width: teamWidth,
      x: contentX + positionWidth,
    },
    {
      align: "center" as const,
      label: "PTS",
      width: pointsWidth,
      x: contentX + positionWidth + teamWidth + pointsWidth / 2,
    },
    { align: "center" as const, label: "PJ", width: statWidth, x: statsStart },
    {
      align: "center" as const,
      label: "G",
      width: statWidth,
      x: statsStart + statWidth,
    },
    {
      align: "center" as const,
      label: "E",
      width: statWidth,
      x: statsStart + statWidth * 2,
    },
    {
      align: "center" as const,
      label: "P",
      width: statWidth,
      x: statsStart + statWidth * 3,
    },
    {
      align: "center" as const,
      label: "DG",
      width: statWidth,
      x: statsStart + statWidth * 4,
    },
  ];
}

function drawPositionBadge(
  context: CanvasRenderingContext2D,
  position: number,
  x: number,
  centerY: number,
  {
    classification,
    isClub,
    size = 38,
  }: {
    classification?: StandingClassificationStyle;
    isClub: boolean;
    size?: number;
  },
) {
  context.save();
  context.fillStyle =
    classification?.badgeFill ?? (isClub ? "#f4ce0f" : "rgba(255,255,255,0.12)");
  context.strokeStyle = isClub ? "#f4ce0f" : "rgba(255,255,255,0.16)";
  context.lineWidth = isClub ? 4 : 2;
  roundedRect(context, x - size / 2, centerY - size / 2, size, size, 10);
  context.fill();
  context.stroke();
  context.fillStyle = classification || !isClub ? "#ffffff" : "#012f77";
  context.font = `900 ${Math.min(21, Math.round(size * 0.6))}px Arial Black, sans-serif`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(String(position), x, centerY + 1, size - 6);
  context.restore();
}

function drawStatCell(
  context: CanvasRenderingContext2D,
  value: string,
  column: ReturnType<typeof buildColumns>[number],
  y: number,
  rowHeight: number,
) {
  drawTableText(context, value, column.x, y + rowHeight / 2 + 8, {
    align: "center",
    color: "rgba(255,255,255,0.9)",
    font: "800 23px Arial, sans-serif",
    maxWidth: column.width,
  });
}
