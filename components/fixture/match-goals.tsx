import { type LeagueFixtureMatch } from "@/types/fixture";
import { formatRepeatedGoalLabels } from "@/lib/fixture-goals";

export function MatchGoalsList({ match }: { match: LeagueFixtureMatch }) {
  const goalLabels = formatRepeatedGoalLabels(match.goals);

  if (goalLabels.length === 0) {
    return null;
  }

  return (
    <div className="bg-muted/60 rounded-md px-3 py-2 text-xs">
      <p className="font-semibold">Goles</p>
      <p className="text-muted-foreground mt-1">{goalLabels.join(" · ")}</p>
    </div>
  );
}
