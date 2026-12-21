import { type SharePlatePalette } from "@/lib/fixture-plates/convocation/palette";
import {
  type ConvokedPlayer,
  formatDisplayPersonName,
  type PlayerLineAbbreviation,
} from "@/lib/fixture-plates/convocation/roster";
import { roundedRect } from "@/lib/fixture-plates/shapes";
import { fitTextWithEllipsis } from "@/lib/fixture-plates/convocation/text";
import { drawTableText, drawCenteredText } from "@/lib/fixture-plates/text";

export function drawConvocationList(
  context: CanvasRenderingContext2D,
  {
    compact,
    coachName,
    height,
    palette,
    players,
    width,
    x,
    y,
  }: {
    compact: boolean;
    coachName?: string;
    height: number;
    palette: SharePlatePalette;
    players: ConvokedPlayer[];
    width: number;
    x: number;
    y: number;
  },
) {
  context.save();
  const gradient = context.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, "rgba(255,255,255,0.18)");
  gradient.addColorStop(0.55, palette.listMiddle);
  gradient.addColorStop(1, "rgba(255,255,255,0.09)");
  context.fillStyle = gradient;
  roundedRect(context, x, y, width, height, 34);
  context.fill();
  context.restore();

  const padding = compact ? 34 : 42;
  const coachHeight = coachName ? (compact ? 52 : 64) : 0;
  const rowsAvailableHeight = height - padding * 2 - coachHeight - (coachName ? 12 : 0);
  const maxRows = Math.max(1, Math.floor(rowsAvailableHeight / 38));
  const columns = Math.max(1, Math.ceil(players.length / maxRows));
  const rowsPerColumn = Math.ceil(players.length / columns);
  const gap = 18;
  const columnWidth = (width - padding * 2 - (columns - 1) * gap) / columns;
  const rowHeight = Math.min(
    compact ? 58 : 64,
    Math.max(38, Math.floor(rowsAvailableHeight / Math.max(rowsPerColumn, 1))),
  );
  const rowFont = rowHeight < 44 ? 22 : rowHeight < 50 ? 25 : compact ? 27 : 30;
  const jerseyWidth = compact ? 56 : 62;
  const positionWidth = compact ? 58 : 68;

  for (let column = 0; column < columns; column += 1) {
    const columnPlayers = players.slice(
      column * rowsPerColumn,
      column * rowsPerColumn + rowsPerColumn,
    );
    const columnX = x + padding + column * (columnWidth + gap);
    const firstRowY = y + padding;

    columnPlayers.forEach((player, index) => {
      const rowY = firstRowY + index * rowHeight;
      const rowBottom = rowY + rowHeight - 8;
      const isStriped = index % 2 === 0;

      context.save();
      context.fillStyle = isStriped ? palette.rowPrimary : palette.rowSecondary;
      roundedRect(context, columnX, rowY, columnWidth, rowHeight - 8, 18);
      context.fill();
      context.restore();

      context.save();
      context.fillStyle = palette.accent;
      roundedRect(context, columnX + 10, rowY + 8, jerseyWidth, rowHeight - 24, 12);
      context.fill();
      context.fillStyle = palette.jerseyText;
      context.font = `900 ${rowFont}px Arial Black, sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(
        player.jerseyNumber || "--",
        columnX + 10 + jerseyWidth / 2,
        rowY + (rowBottom - rowY) / 2,
        jerseyWidth - 10,
      );
      context.restore();

      const nameX = columnX + 24 + jerseyWidth;
      const positionX = columnX + columnWidth - positionWidth - 10;
      const nameMaxWidth = Math.max(80, positionX - nameX - 12);
      const playerName = fitTextWithEllipsis(
        context,
        formatDisplayPersonName(player.name),
        nameMaxWidth,
        `800 ${rowFont}px Arial, sans-serif`,
      );

      drawTableText(context, playerName, nameX, rowY + rowHeight / 2 + rowFont / 3 - 5, {
        align: "left",
        color: "#ffffff",
        font: `800 ${rowFont}px Arial, sans-serif`,
        maxWidth: nameMaxWidth,
      });

      context.save();
      context.fillStyle = getPositionColor(player.positionAbbreviation);
      roundedRect(context, positionX, rowY + 9, positionWidth, rowHeight - 26, 12);
      context.fill();
      context.fillStyle = "#ffffff";
      context.font = `900 ${Math.max(18, rowFont - 6)}px Arial Black, sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(
        player.positionAbbreviation,
        positionX + positionWidth / 2,
        rowY + (rowBottom - rowY) / 2,
        positionWidth - 8,
      );
      context.restore();
    });
  }

  if (coachName) {
    drawCenteredText(
      context,
      `DT: ${coachName}`,
      x + width / 2,
      y + height - padding + (compact ? 4 : 0),
      {
        color: "rgba(255,255,255,0.86)",
        font: compact ? "800 24px Arial, sans-serif" : "800 30px Arial, sans-serif",
        maxWidth: width - padding * 2,
      },
    );
  }
}

function getPositionColor(position: PlayerLineAbbreviation) {
  const colors: Record<PlayerLineAbbreviation, string> = {
    ARQ: "#6d5dfc",
    DEF: "#0094dc",
    DEL: "#d60b0b",
    MED: "#00866b",
  };

  return colors[position];
}
