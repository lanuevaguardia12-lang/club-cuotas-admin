import { type MatchOutcome, type OutcomeKind } from "@/lib/fixture/team-form";
import { roundedRect } from "@/lib/fixture-plates/shapes";
import { fitTextWithEllipsis } from "@/lib/fixture-plates/text";
import { type TeamProfile } from "@/types/teams";
import { getTeamDisplayName } from "@/lib/team-profiles";

export function drawRecentForm(
  context: CanvasRenderingContext2D,
  {
    align,
    compact,
    outcomes,
    x,
    y,
  }: {
    align: "left" | "right";
    compact: boolean;
    outcomes: MatchOutcome[];
    x: number;
    y: number;
  },
) {
  const chipWidth = compact ? 330 : 360;
  const chipHeight = compact ? 40 : 46;
  const chipGap = compact ? 8 : 10;
  const left = align === "left" ? x : x - chipWidth;

  context.save();
  context.textAlign = align;
  context.fillStyle = "rgba(255,255,255,0.72)";
  context.font = compact ? "800 20px Arial, sans-serif" : "800 24px Arial, sans-serif";
  context.fillText("ULTIMOS PARTIDOS", x, y - (compact ? 14 : 18), chipWidth);
  context.restore();

  const safeOutcomes = outcomes.length > 0 ? outcomes : [getEmptyOutcome()];

  safeOutcomes.slice(0, 3).forEach((outcome, index) => {
    const top = y + index * (chipHeight + chipGap);
    const color = getOutcomeColor(outcome.kind);

    context.save();
    context.fillStyle = color.background;
    context.strokeStyle = color.border;
    context.lineWidth = 2;
    roundedRect(context, left, top, chipWidth, chipHeight, 14);
    context.fill();
    context.stroke();

    context.fillStyle = color.dot;
    context.beginPath();
    context.arc(
      align === "left" ? left + 24 : left + chipWidth - 24,
      top + chipHeight / 2,
      compact ? 7 : 8,
      0,
      Math.PI * 2,
    );
    context.fill();

    context.fillStyle = "#ffffff";
    context.font = compact ? "800 19px Arial, sans-serif" : "800 22px Arial, sans-serif";
    context.textAlign = align;

    const textX = align === "left" ? left + 44 : left + chipWidth - 44;
    const maxWidth = chipWidth - 58;
    const label = `${outcome.label} vs ${outcome.rival ?? "-"}`;

    context.fillText(
      fitTextWithEllipsis(context, label, maxWidth),
      textX,
      top + (compact ? 27 : 31),
      maxWidth,
    );
    context.restore();
  });
}

export function withDisplayRival(
  outcome: MatchOutcome,
  teamProfiles: TeamProfile[],
): MatchOutcome {
  if (!outcome.rival || outcome.rival === "-") {
    return outcome;
  }

  return {
    ...outcome,
    rival: getTeamDisplayName(teamProfiles, outcome.rival),
  };
}

function getEmptyOutcome(): MatchOutcome {
  return {
    kind: "none",
    label: "Sin partidos",
    rival: "-",
  };
}

function getOutcomeColor(kind: OutcomeKind) {
  return {
    draw: {
      background: "rgba(244,206,15,0.18)",
      border: "rgba(244,206,15,0.5)",
      dot: "#f4ce0f",
    },
    loss: {
      background: "rgba(193,2,2,0.24)",
      border: "rgba(255,120,120,0.5)",
      dot: "#ff4b4b",
    },
    none: {
      background: "rgba(255,255,255,0.1)",
      border: "rgba(255,255,255,0.22)",
      dot: "rgba(255,255,255,0.5)",
    },
    win: {
      background: "rgba(16,185,129,0.24)",
      border: "rgba(52,211,153,0.52)",
      dot: "#34d399",
    },
  }[kind];
}
