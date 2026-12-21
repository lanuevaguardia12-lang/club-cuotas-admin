import { renderPlate } from "@/lib/fixture-plates/canvas";
import { type PlateFormat, plateSize } from "@/lib/fixture-plates/dimensions";
import { type LeagueFixtureMatch } from "@/types/fixture";
import { type ConvokedPlayer } from "@/lib/fixture-plates/convocation/roster";
import { type TeamProfile } from "@/types/teams";
import { loadTeamCrestImage } from "@/lib/fixture-plates/table-crest";
import { getMatchRival } from "@/lib/fixture-plates/convocation/names";
import { getSponsorFooterLabelY, drawSponsorFooter } from "@/lib/plate-sponsors";
import { getCompetitionSharePlatePalette } from "@/lib/fixture-plates/convocation/palette";
import { drawBackground } from "@/lib/fixture-plates/convocation/background";
import { drawTeamCrest } from "@/lib/fixture-plates/crest";
import { drawCenteredText } from "@/lib/fixture-plates/text";
import {
  drawPlateMetaText,
  drawWrappedCenteredText,
} from "@/lib/fixture-plates/convocation/text";
import { formatConvocationMatchMeta } from "@/lib/fixture-plates/convocation/match";
import { drawConvocationList } from "@/lib/fixture-plates/convocation/list";

export async function createConvocationBlob({
  coachName,
  format,
  match,
  players,
  teamName,
  teamProfiles,
}: {
  coachName?: string;
  format: PlateFormat;
  match: LeagueFixtureMatch;
  players: ConvokedPlayer[];
  teamName: string;
  teamProfiles: TeamProfile[];
}) {
  const size = plateSize(format);
  const compact = format === "post";
  return renderPlate(size, (context) =>
    drawConvocationPlate(context, {
      compact,
      coachName,
      height: size.height,
      match,
      players,
      teamName,
      teamProfiles,
      width: size.width,
    }),
  );
}

async function drawConvocationPlate(
  context: CanvasRenderingContext2D,
  {
    compact,
    coachName,
    height,
    match,
    players,
    teamName,
    teamProfiles,
    width,
  }: {
    compact: boolean;
    coachName?: string;
    height: number;
    match: LeagueFixtureMatch;
    players: ConvokedPlayer[];
    teamName: string;
    teamProfiles: TeamProfile[];
    width: number;
  },
) {
  const logo = await loadTeamCrestImage(teamProfiles, teamName);
  const rival = getMatchRival(match, teamName);
  const footerY = getSponsorFooterLabelY(height);
  const listY = compact ? 388 : 580;
  const listHeight = footerY - listY - (compact ? 52 : 82);
  const palette = getCompetitionSharePlatePalette(match.competitionKind);

  drawBackground(context, width, height, palette);

  const logoSize = compact ? 112 : 132;
  drawTeamCrest(context, logo, width / 2 - logoSize / 2, compact ? 48 : 86, logoSize, {
    fallback: "LNG",
    framed: false,
  });

  drawCenteredText(context, "CONVOCADOS", width / 2, compact ? 230 : 342, {
    color: "#ffffff",
    font: compact
      ? "900 76px Impact, Arial Black, sans-serif"
      : "900 94px Impact, Arial Black, sans-serif",
    maxWidth: width - 130,
    shadowBlur: 26,
    shadowColor: palette.titleShadow,
  });

  drawPlateMetaText(
    context,
    formatConvocationMatchMeta(match),
    width / 2,
    compact ? 292 : 426,
    {
      background: match.competitionKind === "cup",
      color: match.competitionKind === "cup" ? "#fff0b8" : "rgba(255,255,255,0.88)",
      font: compact ? "800 30px Arial, sans-serif" : "800 36px Arial, sans-serif",
      maxWidth: width - 160,
    },
  );

  drawWrappedCenteredText(
    context,
    `VS ${rival}`,
    width / 2,
    compact ? 344 : 506,
    width - 140,
    {
      color: palette.accent,
      font: compact
        ? "900 38px Arial Black, Impact, sans-serif"
        : "900 48px Arial Black, Impact, sans-serif",
      lineHeight: compact ? 44 : 56,
      maxLines: 2,
      uppercase: true,
    },
  );

  drawConvocationList(context, {
    compact,
    coachName,
    height: listHeight,
    palette,
    players,
    width: width - (compact ? 112 : 128),
    x: compact ? 56 : 64,
    y: listY,
  });

  await drawSponsorFooter(context);
}
