import { type LeagueFixtureMatch } from "@/types/fixture";
import { formatRepeatedGoalLabels } from "@/lib/fixture-goals";

export function MatchGoalsList({ match }: { match: LeagueFixtureMatch }) {
  const goalLabels = formatRepeatedGoalLabels(match.goals);

  if (goalLabels.length === 0) {
    return match.status === "played" ? (
      <p className="text-muted-foreground text-sm">Sin detalle de goles publicado.</p>
    ) : null;
  }

  return (
    <div className="bg-muted/60 rounded-xl px-4 py-3 text-sm">
      <p className="font-semibold">Goles</p>
      <p className="text-muted-foreground mt-1">{goalLabels.join(" · ")}</p>
    </div>
  );
}
