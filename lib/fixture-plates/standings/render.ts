import { renderPlate } from "@/lib/fixture-plates/canvas";
import { type LeagueStandingRow } from "@/types/fixture";
import { type PlateFormat, plateSize } from "@/lib/fixture-plates/dimensions";
import { type TeamProfile } from "@/types/teams";
import { loadTeamCrestImage } from "@/lib/fixture-plates/table-crest";
import { getSponsorFooterLabelY, drawSponsorFooter } from "@/lib/plate-sponsors";
import { getStandingsClassifications } from "@/lib/standings-classification";
import {
  getStandingsLegendRows,
  drawStandingsLegend,
} from "@/lib/fixture-plates/standings/legend";
import { drawBackground } from "@/lib/fixture-plates/standings/background";
import { drawTeamCrest } from "@/lib/fixture-plates/crest";
import { drawCenteredText } from "@/lib/fixture-plates/text";
import { drawStandingsTable } from "@/lib/fixture-plates/standings/table";

export async function createStandingsBlob(
  rows: LeagueStandingRow[],
  format: PlateFormat,
  metadata: {
    categoryName?: string;
    competitionName?: string;
    teamName: string;
    teamProfiles: TeamProfile[];
  },
) {
  const size = plateSize(format);

  return renderPlate(size, (context) =>
    drawStandingsPlate(context, rows, format, metadata),
  );
}

async function drawStandingsPlate(
  context: CanvasRenderingContext2D,
  rows: LeagueStandingRow[],
  format: PlateFormat,
  {
    categoryName,
    competitionName,
    teamName,
    teamProfiles,
  }: {
    categoryName?: string;
    competitionName?: string;
    teamName: string;
    teamProfiles: TeamProfile[];
  },
) {
  const compact = format === "post";
  const { width, height } = plateSize(format);
  const logo = await loadTeamCrestImage(teamProfiles, teamName);
  const footerY = getSponsorFooterLabelY(height);
  const tableY = compact ? 338 : 474;
  const tableX = compact ? 58 : 64;
  const tableWidth = width - tableX * 2;
  const classifications = getStandingsClassifications(
    categoryName,
    rows,
    competitionName,
  );
  const legendRows = getStandingsLegendRows(
    context,
    classifications,
    compact,
    tableWidth,
  );
  const pillHeight = compact ? 42 : 48;
  const legendGap = compact ? 12 : 14;
  const legendHeight =
    legendRows.length * pillHeight + Math.max(legendRows.length - 1, 0) * legendGap;
  const legendY = footerY - (compact ? 44 : 76) - legendHeight;
  const tableBottom = legendY - (compact ? 26 : 42);

  drawBackground(context, width, height);

  const logoSize = compact ? 118 : 136;
  drawTeamCrest(context, logo, width / 2 - logoSize / 2, compact ? 54 : 94, logoSize, {
    fallback: "LNG",
    framed: false,
  });

  drawCenteredText(context, "TABLA DE POSICIONES", width / 2, compact ? 230 : 328, {
    color: "#ffffff",
    font: compact
      ? "900 68px Impact, Arial Black, sans-serif"
      : "900 76px Impact, Arial Black, sans-serif",
    maxWidth: width - 120,
    shadowBlur: 24,
    shadowColor: "rgba(102,220,255,0.34)",
  });

  const subtitle = [competitionName, categoryName].filter(Boolean).join(" / ");

  if (subtitle) {
    drawCenteredText(context, subtitle, width / 2, compact ? 286 : 392, {
      color: "rgba(255,255,255,0.84)",
      font: compact ? "800 28px Arial, sans-serif" : "800 34px Arial, sans-serif",
      maxWidth: width - 150,
    });
  }

  drawStandingsTable(context, {
    height: tableBottom - tableY,
    rows,
    classifications,
    tableX,
    tableY,
    tableWidth,
    teamName,
  });

  drawStandingsLegend(context, {
    compact,
    legendRows,
    tableWidth,
    tableX,
    y: legendY,
  });

  await drawSponsorFooter(context);
}
