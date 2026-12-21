import { type MatchOutcome } from "@/lib/fixture/team-form";
import { type SharePlatePalette } from "@/lib/fixture-plates/next/palette";
import { type TeamProfile } from "@/types/teams";
import { getTeamDisplayName } from "@/lib/team-profiles";
import { getSharedTeamNameFontSize } from "@/lib/fixture-plates/next/team-name";
import { loadTeamCrestImage } from "@/lib/fixture-plates/next/crest";
import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawPlateTeamBlock } from "@/lib/fixture-plates/next/team-block";
import { drawMiddleText } from "@/lib/fixture-plates/next/text";
import { drawRecentForm } from "@/lib/fixture-plates/next/form";

export async function drawMatchup(
  context: CanvasRenderingContext2D,
  {
    clubTeamName,
    compact,
    localPosition,
    localRecentMatches,
    localTeam,
    palette,
    showRecentForm,
    teamProfiles,
    visitorPosition,
    visitorRecentMatches,
    visitorTeam,
    width,
    y,
  }: {
    clubTeamName: string;
    compact: boolean;
    localPosition?: string;
    localRecentMatches: MatchOutcome[];
    localTeam: string;
    palette: SharePlatePalette;
    showRecentForm: boolean;
    teamProfiles: TeamProfile[];
    visitorPosition?: string;
    visitorRecentMatches: MatchOutcome[];
    visitorTeam: string;
    width: number;
    y: number;
  },
) {
  const cardHeight = showRecentForm ? (compact ? 590 : 680) : compact ? 505 : 580;
  const cardX = compact ? 74 : 82;
  const cardWidth = width - cardX * 2;
  const sidePadding = compact ? 58 : 68;
  const teamColumnWidth = compact ? 260 : 300;
  const crestSize = compact ? 118 : 142;
  const crestTop = y + (compact ? 70 : 84);
  const nameTop = crestTop + crestSize + (compact ? 30 : 36);
  const roleY = nameTop + (compact ? 74 : 84);
  const versusY = crestTop + crestSize / 2;
  const recentFormY = y + (compact ? 382 : 458);
  const localDisplayName = getTeamDisplayName(teamProfiles, localTeam);
  const visitorDisplayName = getTeamDisplayName(teamProfiles, visitorTeam);
  const teamNameFontSize = getSharedTeamNameFontSize(
    context,
    [localDisplayName, visitorDisplayName],
    compact ? 24 : 28,
    teamColumnWidth,
    compact ? 18 : 21,
  );
  const [localCrest, visitorCrest] = await Promise.all([
    loadTeamCrestImage(teamProfiles, localTeam, clubTeamName),
    loadTeamCrestImage(teamProfiles, visitorTeam, clubTeamName),
  ]);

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

  drawPlateTeamBlock(context, {
    compact,
    crest: localCrest,
    crestSize,
    crestTop,
    label: localDisplayName,
    maxWidth: teamColumnWidth,
    nameFontSize: teamNameFontSize,
    palette,
    role: localPosition ? `Local · ${localPosition}` : "Local",
    roleY,
    x: cardX + sidePadding + teamColumnWidth / 2,
    y: nameTop,
  });

  drawPlateTeamBlock(context, {
    compact,
    crest: visitorCrest,
    crestSize,
    crestTop,
    label: visitorDisplayName,
    maxWidth: teamColumnWidth,
    nameFontSize: teamNameFontSize,
    palette,
    role: visitorPosition ? `Visita · ${visitorPosition}` : "Visita",
    roleY,
    x: cardX + cardWidth - sidePadding - teamColumnWidth / 2,
    y: nameTop,
  });

  drawMiddleText(context, "VS", width / 2, versusY, {
    color: palette.accent,
    font: compact
      ? "900 94px Arial Black, Impact, sans-serif"
      : "900 112px Arial Black, Impact, sans-serif",
    shadowBlur: 28,
    shadowColor: palette.titleShadow,
  });

  if (showRecentForm) {
    drawRecentForm(context, {
      align: "left",
      compact,
      outcomes: localRecentMatches,
      x: cardX + sidePadding,
      y: recentFormY,
    });

    drawRecentForm(context, {
      align: "right",
      compact,
      outcomes: visitorRecentMatches,
      x: cardX + cardWidth - sidePadding,
      y: recentFormY,
    });
  }
}
