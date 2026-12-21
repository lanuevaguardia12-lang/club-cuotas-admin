import { type LeagueFixtureMatch } from "@/types/fixture";
import { cn } from "@/lib/utils";

export function MatchTeamScore({
  penaltyScore,
  score,
}: {
  penaltyScore?: number;
  score?: number;
}) {
  return (
    <span className="shrink-0 text-xl font-bold tracking-normal">
      {score ?? 0}
      {typeof penaltyScore === "number" ? (
        <span className="ml-1 align-baseline text-sm font-semibold opacity-80">
          ({penaltyScore})
        </span>
      ) : null}
    </span>
  );
}

export function MatchScore({ match }: { match: LeagueFixtureMatch }) {
  const label = formatMatchScore(match);

  return (
    <span
      className={cn(
        "bg-muted text-muted-foreground inline-flex h-9 items-center justify-center rounded-md px-2 text-sm font-bold whitespace-nowrap",
        match.status === "played" && "bg-primary text-primary-foreground",
        match.status === "without-result" && "bg-accent text-accent-foreground",
      )}
    >
      {label}
    </span>
  );
}

function formatMatchScore(match: LeagueFixtureMatch) {
  if (
    match.status === "played" &&
    typeof match.localScore === "number" &&
    typeof match.visitorScore === "number"
  ) {
    const score = `${match.localScore}-${match.visitorScore}`;

    return hasPenaltyScore(match)
      ? `${score} (${match.localPenaltyScore}-${match.visitorPenaltyScore} pen)`
      : score;
  }

  return match.status === "without-result" ? "S/R" : "vs";
}

function hasPenaltyScore(match: LeagueFixtureMatch) {
  return (
    typeof match.localPenaltyScore === "number" &&
    typeof match.visitorPenaltyScore === "number"
  );
}
