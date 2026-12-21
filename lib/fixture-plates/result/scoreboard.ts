import { type LoadedTeamCrest, drawTeamCrest } from "@/lib/fixture-plates/crest";
import { type SharePlatePalette } from "@/lib/fixture-plates/result/palette";
import { type ResultView, getAppTeamWonResult } from "@/lib/fixture-plates/result/result";
import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawCenteredText, getClampedLines } from "@/lib/fixture-plates/text";
import { getFittedVersusTeamNameFontSize } from "@/lib/fixture-plates/result/team-name";

export function drawScoreboard(
  context: CanvasRenderingContext2D,
  {
    compact,
    localCrest,
    palette,
    result,
    visitorCrest,
    width,
    y,
  }: {
    compact: boolean;
    localCrest: LoadedTeamCrest;
    palette: SharePlatePalette;
    result: ResultView;
    visitorCrest: LoadedTeamCrest;
    width: number;
    y: number;
  },
) {
  const hasPenalties =
    typeof result.localPenaltyScore === "number" &&
    typeof result.visitorPenaltyScore === "number";
  const cardHeight = hasPenalties ? (compact ? 330 : 410) : compact ? 300 : 360;
  const cardX = compact ? 78 : 90;
  const cardWidth = width - cardX * 2;
  const centerY = y + cardHeight / 2 - (hasPenalties ? (compact ? 20 : 26) : 0);
  const teamColumnWidth = compact ? 230 : 270;
  const sideX = compact ? cardX + 172 : cardX + 205;
  const mainScoreY = centerY + (compact ? 34 : 45);
  const penaltyScoreY = mainScoreY + (compact ? 58 : 74);

  context.save();
  const cardGradient = context.createLinearGradient(
    cardX,
    y,
    cardX + cardWidth,
    y + cardHeight,
  );
  cardGradient.addColorStop(0, "rgba(255,255,255,0.16)");
  cardGradient.addColorStop(0.5, palette.cardMiddle);
  cardGradient.addColorStop(1, "rgba(255,255,255,0.08)");
  context.fillStyle = cardGradient;
  context.strokeStyle = palette.cardStroke;
  context.lineWidth = 4;
  roundedRect(context, cardX, y, cardWidth, cardHeight, 34);
  context.fill();
  context.stroke();
  context.restore();

  drawScoreboardTeam(context, {
    compact,
    crest: localCrest,
    label: result.localName,
    maxWidth: teamColumnWidth,
    x: sideX,
    y: centerY,
  });

  drawScoreboardTeam(context, {
    compact,
    crest: visitorCrest,
    label: result.visitorName,
    maxWidth: teamColumnWidth,
    x: width - sideX,
    y: centerY,
  });

  drawCenteredText(
    context,
    `${result.localScore} - ${result.visitorScore}`,
    width / 2,
    mainScoreY,
    {
      color: getAppTeamWonResult(result) ? palette.accent : "#ffffff",
      font: compact
        ? "900 116px Arial Black, Impact, sans-serif"
        : "900 148px Arial Black, Impact, sans-serif",
      shadowBlur: 24,
      shadowColor: palette.scoreWinnerShadow,
    },
  );

  if (hasPenalties) {
    drawPenaltyScore(context, {
      compact,
      palette,
      result,
      width,
      y: penaltyScoreY,
    });
  }
}

function drawPenaltyScore(
  context: CanvasRenderingContext2D,
  {
    compact,
    palette,
    result,
    width,
    y,
  }: {
    compact: boolean;
    palette: SharePlatePalette;
    result: ResultView;
    width: number;
    y: number;
  },
) {
  const leftX = width / 2 - (compact ? 126 : 154);
  const rightX = width / 2 + (compact ? 126 : 154);

  drawCenteredText(context, `(${result.localPenaltyScore})`, leftX, y, {
    color: "#ffffff",
    font: compact
      ? "900 52px Arial Black, sans-serif"
      : "900 64px Arial Black, sans-serif",
    shadowBlur: 16,
    shadowColor: "rgba(0,0,0,0.3)",
  });
  drawCenteredText(context, "PEN", width / 2, y - (compact ? 6 : 8), {
    color: palette.accent,
    font: compact
      ? "900 28px Arial Black, sans-serif"
      : "900 34px Arial Black, sans-serif",
    letterSpacing: 4,
    shadowBlur: 12,
    shadowColor: palette.scoreWinnerShadow,
  });
  drawCenteredText(context, `(${result.visitorPenaltyScore})`, rightX, y, {
    color: "#ffffff",
    font: compact
      ? "900 52px Arial Black, sans-serif"
      : "900 64px Arial Black, sans-serif",
    shadowBlur: 16,
    shadowColor: "rgba(0,0,0,0.3)",
  });
}

function drawScoreboardTeam(
  context: CanvasRenderingContext2D,
  {
    compact,
    crest,
    label,
    maxWidth,
    x,
    y,
  }: {
    compact: boolean;
    crest: LoadedTeamCrest;
    label: string;
    maxWidth: number;
    x: number;
    y: number;
  },
) {
  const crestSize = compact ? 76 : 106;
  const crestY = y - crestSize / 2 - (compact ? 16 : 20);
  const nameY = y + crestSize / 2 + (compact ? 26 : 32);

  const fontSize = getFittedVersusTeamNameFontSize(
    context,
    label,
    compact ? 20 : 24,
    maxWidth,
    compact ? 16 : 19,
  );
  const lineHeight = Math.round(fontSize * 1.16);
  const lines = getClampedLines(
    context,
    label.toUpperCase(),
    maxWidth,
    2,
    `500 ${fontSize}px Arial, sans-serif`,
  );
  const firstLineY = nameY + (2 - lines.length) * (lineHeight / 2);

  drawTeamCrest(context, crest, x - crestSize / 2, crestY, crestSize);

  context.save();
  context.fillStyle = "rgba(255,255,255,0.88)";
  context.font = `500 ${fontSize}px Arial, sans-serif`;
  context.textAlign = "center";
  context.shadowBlur = 12;
  context.shadowColor = "rgba(0,0,0,0.28)";

  lines.forEach((line, index) => {
    context.fillText(line, x, firstLineY + index * lineHeight, maxWidth);
  });

  context.restore();
}
