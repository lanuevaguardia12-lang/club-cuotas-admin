import { type SharePlatePalette } from "@/lib/fixture-plates/result/palette";
import { roundedRect } from "@/lib/fixture-plates/shapes";
import { drawCenteredText } from "@/lib/fixture-plates/text";
import { drawWrappedCenteredText } from "@/lib/fixture-plates/result/text";
import { type LeagueFixtureMatch } from "@/types/fixture";
import { sameTeam, normalizeTeamKey } from "@/lib/fixture-plates/result/team";
import { stripGoalCountMarker, parseGoalCountMarker } from "@/lib/fixture-goals";

export function drawScorersBlock(
  context: CanvasRenderingContext2D,
  {
    compact,
    palette,
    scorers,
    width,
    y,
  }: {
    compact: boolean;
    palette: SharePlatePalette;
    scorers: string[];
    width: number;
    y: number;
  },
) {
  const height = compact ? 190 : 230;

  context.save();
  context.fillStyle = palette.scorerBackground;
  context.strokeStyle = palette.scorerStroke;
  context.lineWidth = 3;
  roundedRect(context, 120, y, width - 240, height, 30);
  context.fill();
  context.stroke();
  context.restore();

  drawCenteredText(context, "GOLES LNG", width / 2, y + (compact ? 58 : 68), {
    color: palette.accent,
    font: compact
      ? "900 32px Arial Black, sans-serif"
      : "900 38px Arial Black, sans-serif",
    letterSpacing: 3,
  });

  drawWrappedCenteredText(
    context,
    scorers.join(" · "),
    width / 2,
    y + (compact ? 112 : 132),
    width - 300,
    {
      color: "#ffffff",
      font: compact ? "800 32px Arial, sans-serif" : "800 38px Arial, sans-serif",
      lineHeight: compact ? 42 : 48,
      maxLines: 2,
      shadowBlur: 10,
      shadowColor: "rgba(0,0,0,0.35)",
      uppercase: false,
    },
  );
}

export function getTeamGoalScorers(match: LeagueFixtureMatch, teamName: string) {
  const fromEvents = match.goalEvents
    .filter((event) => sameTeam(event.teamName, teamName) && !event.ownGoal)
    .map((event) => cleanGoalScorerName(event.playerName))
    .filter(Boolean);

  if (fromEvents.length > 0) {
    return formatRepeatedGoalScorers(fromEvents);
  }

  if (match.manualGoalScorers?.length) {
    return formatRepeatedGoalScorers(
      match.manualGoalScorers.map(cleanGoalScorerName).filter(Boolean),
    );
  }

  return formatRepeatedGoalScorers(
    match.goals.flatMap((goal) => extractGoalScorers(goal, teamName)),
  );
}

function extractGoalScorers(goal: string, teamName: string) {
  const [label, detail] = goal.split(":");

  if (detail && sameTeam(label, teamName)) {
    return detail.split(/[,;·]/).map(cleanGoalScorerName).filter(Boolean);
  }

  if (normalizeTeamKey(goal).includes(normalizeTeamKey(teamName))) {
    return [goal.replace(/^.*?:/, "")].map(cleanGoalScorerName).filter(Boolean);
  }

  return [];
}

function cleanGoalScorerName(value: string) {
  return stripGoalCountMarker(value)
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatRepeatedGoalScorers(scorers: string[]) {
  const scorersByKey = new Map<string, { count: number; name: string }>();

  for (const scorer of scorers) {
    const name = cleanGoalScorerName(scorer);
    const count = parseGoalCountMarker(scorer);
    const key = normalizeScorerKey(name);

    if (!key) {
      continue;
    }

    const existing = scorersByKey.get(key);

    if (existing) {
      existing.count += count;
    } else {
      scorersByKey.set(key, { count, name });
    }
  }

  return [...scorersByKey.values()].map(({ count, name }) =>
    count > 1 ? `${name} x${count}` : name,
  );
}

function normalizeScorerKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
