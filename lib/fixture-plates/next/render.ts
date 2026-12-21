import { renderPlate } from "@/lib/fixture-plates/canvas";
import { type LeagueFixtureMatch, type LeagueStandingRow } from "@/types/fixture";
import { type PlateFormat, plateSize } from "@/lib/fixture-plates/dimensions";
import { type TeamProfile } from "@/types/teams";
import { getCompetitionSharePlatePalette } from "@/lib/fixture-plates/next/palette";
import { loadTeamCrestImage } from "@/lib/fixture-plates/next/crest";
import {
  getLastPlayedMatchesForTeam,
  getTeamMatchOutcome,
} from "@/lib/fixture/team-form";
import { withDisplayRival } from "@/lib/fixture-plates/next/form";
import { drawBackground } from "@/lib/fixture-plates/next/background";
import { drawTeamCrest } from "@/lib/fixture-plates/crest";
import { drawCenteredText } from "@/lib/fixture-plates/text";
import { drawPlateMetaText } from "@/lib/fixture-plates/next/text";
import { formatCompetition } from "@/lib/fixture-plates/labels";
import { formatMatchDate } from "@/lib/fixture-plates/next/date";
import { drawTimePill } from "@/lib/fixture-plates/next/time-pill";
import { drawMatchup } from "@/lib/fixture-plates/next/matchup";
import { getTeamPositionLabel } from "@/lib/fixture-plates/next/position";
import { drawFriendlyNote } from "@/lib/fixture-plates/next/friendly-note";

export async function createNextMatchBlob(
  match: LeagueFixtureMatch,
  format: PlateFormat,
  matches: LeagueFixtureMatch[],
  standings: LeagueStandingRow[],
  teamName: string,
  teamProfiles: TeamProfile[],
) {
  const size = plateSize(format);

  return renderPlate(size, (context) =>
    drawNextMatchPlate(
      context,
      match,
      format,
      matches,
      standings,
      teamName,
      teamProfiles,
    ),
  );
}

async function drawNextMatchPlate(
  context: CanvasRenderingContext2D,
  match: LeagueFixtureMatch,
  format: PlateFormat,
  matches: LeagueFixtureMatch[],
  standings: LeagueStandingRow[],
  teamName: string,
  teamProfiles: TeamProfile[],
) {
  const { width, height } = plateSize(format);
  const compact = format === "post";
  const palette = getCompetitionSharePlatePalette(match.competitionKind);
  const showStandingPositions = match.competitionKind === "league";
  const showRecentForm = match.competitionKind !== "friendly";
  const clubCrest = await loadTeamCrestImage(teamProfiles, teamName, teamName);
  const localRecentMatches = getLastPlayedMatchesForTeam(matches, match.localTeam, match)
    .slice(0, 3)
    .map((recentMatch) =>
      withDisplayRival(getTeamMatchOutcome(recentMatch, match.localTeam), teamProfiles),
    );
  const visitorRecentMatches = getLastPlayedMatchesForTeam(
    matches,
    match.visitorTeam,
    match,
  )
    .slice(0, 3)
    .map((recentMatch) =>
      withDisplayRival(getTeamMatchOutcome(recentMatch, match.visitorTeam), teamProfiles),
    );

  drawBackground(context, width, height, palette);

  const logoSize = compact ? 118 : 144;
  drawTeamCrest(
    context,
    clubCrest,
    width / 2 - logoSize / 2,
    compact ? 70 : 108,
    logoSize,
    { framed: false },
  );

  drawCenteredText(context, "PROXIMO PARTIDO", width / 2, compact ? 284 : 382, {
    color: palette.titleColor,
    font: compact
      ? "900 78px Impact, Arial Black, sans-serif"
      : "900 92px Impact, Arial Black, sans-serif",
    maxWidth: width - 120,
    shadowBlur: 24,
    shadowColor: palette.titleShadow,
  });

  drawPlateMetaText(
    context,
    `${formatCompetition(match)} / ${formatMatchDate(match)}`,
    width / 2,
    compact ? 374 : 492,
    {
      background: match.competitionKind === "cup" || match.competitionKind === "friendly",
      backgroundColor: palette.metaBackground,
      color: palette.metaColor,
      font: compact ? "800 34px Arial, sans-serif" : "800 40px Arial, sans-serif",
      maxWidth: width - 140,
    },
  );

  drawTimePill(context, {
    compact,
    palette,
    time: match.time || "Horario a confirmar",
    width,
    y: compact ? 422 : 552,
  });

  await drawMatchup(context, {
    clubTeamName: teamName,
    compact,
    localPosition: showStandingPositions
      ? getTeamPositionLabel(standings, match.localTeam)
      : undefined,
    localRecentMatches,
    localTeam: match.localTeam,
    palette,
    showRecentForm,
    visitorPosition: showStandingPositions
      ? getTeamPositionLabel(standings, match.visitorTeam)
      : undefined,
    visitorRecentMatches,
    visitorTeam: match.visitorTeam,
    teamProfiles,
    width,
    y: compact ? 580 : 790,
  });

  if (match.competitionKind === "friendly") {
    drawFriendlyNote(context, {
      compact,
      width,
      y: compact ? 1112 : 1544,
    });
  }

  drawCenteredText(
    context,
    "LA NUEVA GUARDIA",
    width / 2,
    height - (compact ? 78 : 108),
    {
      color: palette.footerColor,
      font: compact ? "800 30px Arial, sans-serif" : "800 34px Arial, sans-serif",
      letterSpacing: 0,
      maxWidth: width - 160,
    },
  );
}
