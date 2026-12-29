import type { FixtureContentProps } from "@/components/fixture/fixture-props";
import { MatchCard } from "./match-card";
import { SportsPanel } from "@/components/sports/panel";
import { StatStrip } from "@/components/sports/stat-strip";

export function SummaryTab({
  canShareAlternateResultFormats = false,
  data,
  teamProfiles = [],
}: FixtureContentProps) {
  const nextMatch =
    data.nextMatches[0] ?? data.clubMatches.find((match) => match.status === "pending");
  const lastMatch =
    data.lastMatches[0] ??
    [...data.clubMatches].reverse().find((match) => match.status === "played");
  const common = {
    rows: data.standings,
    teamProfiles,
    matches: data.allCompetitionMatches.length
      ? data.allCompetitionMatches
      : data.matches,
  };
  const standing = data.clubStanding;
  return (
    <section className="grid min-w-0 gap-4">
      <SportsPanel
        title="Resumen del torneo"
        feature={
          <StatStrip
            className="pt-5"
            items={[
              {
                label: "Posición",
                value: standing ? "#" + standing.position : undefined,
              },
              { label: "Ganados", value: standing?.won },
              { label: "Empatados", value: standing?.drawn },
              { label: "Perdidos", value: standing?.lost },
              { label: "Goles a favor", value: standing?.goalsFor },
              { label: "Goles en contra", value: standing?.goalsAgainst },
            ]}
          />
        }
      />
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <MatchCard {...common} kind="next" match={nextMatch} />
        <MatchCard
          {...common}
          kind="last"
          match={lastMatch}
          canShareAlternateResultFormats={canShareAlternateResultFormats}
        />
      </div>
    </section>
  );
}
