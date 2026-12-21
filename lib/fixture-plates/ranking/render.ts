import { renderPlate } from "@/lib/fixture-plates/canvas";
import { type RankingShareRow } from "@/lib/fixture-plates/ranking/rows";
import { type PlateFormat, plateSize } from "@/lib/fixture-plates/dimensions";
import { type TeamProfile } from "@/types/teams";
import { loadTeamCrestImage } from "@/lib/fixture-plates/table-crest";
import { getSponsorFooterLabelY, drawSponsorFooter } from "@/lib/plate-sponsors";
import { drawBackground } from "@/lib/fixture-plates/ranking/background";
import { drawTeamCrest } from "@/lib/fixture-plates/crest";
import { drawCenteredText } from "@/lib/fixture-plates/text";
import { drawRankingTable } from "@/lib/fixture-plates/ranking/table";

export async function createRankingBlob(
  rows: RankingShareRow[],
  format: PlateFormat,
  showSponsors: boolean,
  metadata: {
    primaryLabel: string;
    secondaryLabel?: string;
    subtitle?: string;
    teamName: string;
    teamProfiles: TeamProfile[];
    title: string;
    valueLabel: string;
  },
) {
  const size = plateSize(format);
  const compact = format === "post";
  return renderPlate(size, (context) =>
    drawRankingPlate(context, rows, compact, showSponsors, metadata),
  );
}

async function drawRankingPlate(
  context: CanvasRenderingContext2D,
  rows: RankingShareRow[],
  compact: boolean,
  showSponsors: boolean,
  {
    primaryLabel,
    secondaryLabel,
    subtitle,
    teamName,
    teamProfiles,
    title,
    valueLabel,
  }: {
    primaryLabel: string;
    secondaryLabel?: string;
    subtitle?: string;
    teamName: string;
    teamProfiles: TeamProfile[];
    title: string;
    valueLabel: string;
  },
) {
  const { width, height } = context.canvas;
  const logo = await loadTeamCrestImage(teamProfiles, teamName);
  const footerY = showSponsors
    ? getSponsorFooterLabelY(height)
    : height - (compact ? 70 : 108);
  const tableY = compact ? 338 : 486;
  const tableX = compact ? 58 : 64;
  const tableWidth = width - tableX * 2;
  const tableBottom = footerY - (compact ? 50 : 82);

  drawBackground(context, width, height);

  const logoSize = compact ? 118 : 136;
  drawTeamCrest(context, logo, width / 2 - logoSize / 2, compact ? 54 : 94, logoSize, {
    fallback: "LNG",
    framed: false,
  });

  drawCenteredText(context, title.toUpperCase(), width / 2, compact ? 230 : 330, {
    color: "#ffffff",
    font: compact
      ? "900 72px Impact, Arial Black, sans-serif"
      : "900 82px Impact, Arial Black, sans-serif",
    maxWidth: width - 120,
    shadowBlur: 24,
    shadowColor: "rgba(102,220,255,0.34)",
  });

  if (subtitle) {
    drawCenteredText(context, subtitle, width / 2, compact ? 286 : 398, {
      color: "rgba(255,255,255,0.84)",
      font: compact ? "800 28px Arial, sans-serif" : "800 34px Arial, sans-serif",
      maxWidth: width - 150,
    });
  }

  drawRankingTable(context, {
    height: tableBottom - tableY,
    primaryLabel,
    rows,
    secondaryLabel,
    tableWidth,
    tableX,
    tableY,
    valueLabel,
  });

  if (showSponsors) {
    await drawSponsorFooter(context);
    return;
  }

  drawCenteredText(context, "LA NUEVA GUARDIA", width / 2, footerY, {
    color: "rgba(255,255,255,0.72)",
    font: compact ? "800 30px Arial, sans-serif" : "800 34px Arial, sans-serif",
    letterSpacing: 0,
    maxWidth: width - 160,
  });
}
