import { renderPlate } from "@/lib/fixture-plates/canvas";
import { type LeagueFixtureMatch } from "@/types/fixture";
import {
  type ResultShareFormat,
  getCanvasSize,
  isPhotoOverlayFormat,
} from "@/lib/fixture-plates/result/format";
import { type TeamProfile } from "@/types/teams";
import { getCompetitionSharePlatePalette } from "@/lib/fixture-plates/result/palette";
import { drawPhotoOverlayMatchResultPlate } from "@/lib/fixture-plates/result/photo";
import { getResultView } from "@/lib/fixture-plates/result/result";
import {
  getTeamGoalScorers,
  drawScorersBlock,
} from "@/lib/fixture-plates/result/scorers";
import { loadTeamCrestImage } from "@/lib/fixture-plates/result/crest";
import { drawBackground } from "@/lib/fixture-plates/result/background";
import { drawTeamCrest } from "@/lib/fixture-plates/crest";
import { drawCenteredText } from "@/lib/fixture-plates/text";
import { drawPlateMetaText } from "@/lib/fixture-plates/result/text";
import { formatResultDate } from "@/lib/fixture-plates/result/date";
import { formatCompetition } from "@/lib/fixture-plates/labels";
import { drawScoreboard } from "@/lib/fixture-plates/result/scoreboard";
import { drawSponsorFooter } from "@/lib/plate-sponsors";

export async function createMatchResultBlob(
  match: LeagueFixtureMatch,
  teamName: string,
  format: ResultShareFormat,
  teamProfiles: TeamProfile[],
  backgroundImageSrc?: string,
) {
  const size = getCanvasSize(format);

  return renderPlate(size, (context) =>
    drawMatchResultPlate(
      context,
      match,
      teamName,
      format,
      teamProfiles,
      backgroundImageSrc,
    ),
  );
}

async function drawMatchResultPlate(
  context: CanvasRenderingContext2D,
  match: LeagueFixtureMatch,
  teamName: string,
  format: ResultShareFormat,
  teamProfiles: TeamProfile[],
  backgroundImageSrc?: string,
) {
  const { height, width } = getCanvasSize(format);
  const palette = getCompetitionSharePlatePalette(match.competitionKind);

  if (isPhotoOverlayFormat(format)) {
    await drawPhotoOverlayMatchResultPlate(
      context,
      match,
      teamName,
      format,
      teamProfiles,
      backgroundImageSrc,
      palette,
    );
    return;
  }

  const compact = format === "post";
  const result = getResultView(match, teamName, teamProfiles);
  const scorers = getTeamGoalScorers(match, teamName);
  const [clubCrest, localCrest, visitorCrest] = await Promise.all([
    loadTeamCrestImage(teamProfiles, teamName, teamName),
    loadTeamCrestImage(teamProfiles, match.localTeam, teamName),
    loadTeamCrestImage(teamProfiles, match.visitorTeam, teamName),
  ]);

  drawBackground(context, width, height, palette);

  const logoSize = compact ? 118 : 144;
  drawTeamCrest(
    context,
    clubCrest,
    width / 2 - logoSize / 2,
    compact ? 80 : 108,
    logoSize,
    { framed: false },
  );

  drawCenteredText(context, "RESULTADO FINAL", width / 2, compact ? 300 : 386, {
    color: "#ffffff",
    font: compact
      ? "900 82px Impact, Arial Black, sans-serif"
      : "900 92px Impact, Arial Black, sans-serif",
    maxWidth: width - 130,
    shadowBlur: 24,
    shadowColor: palette.titleShadow,
  });

  drawPlateMetaText(
    context,
    `${formatResultDate(match.dateIso)} / ${formatCompetition(match)}`,
    width / 2,
    compact ? 382 : 494,
    {
      background: match.competitionKind === "cup",
      color: match.competitionKind === "cup" ? "#fff0b8" : "rgba(255,255,255,0.88)",
      font: compact ? "800 34px Arial, sans-serif" : "800 38px Arial, sans-serif",
      maxWidth: width - 150,
    },
  );

  drawScoreboard(context, {
    compact,
    localCrest,
    palette,
    result,
    visitorCrest,
    width,
    y: compact ? 470 : 690,
  });

  if (scorers.length > 0) {
    drawScorersBlock(context, {
      compact,
      palette,
      scorers,
      width,
      y: compact ? 850 : 1210,
    });
  }

  await drawSponsorFooter(context);
}
