import Link from "next/link";
import { Button } from "@/components/ui/button";
import { buildFixtureHref } from "@/lib/fixture/navigation";
import { Trophy } from "lucide-react";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { areSameFixtureTeam } from "@/lib/fixture/team-form";
import type { LeagueFixtureData } from "@/types/fixture";
import type { TeamProfile } from "@/types/teams";
import { SportsPanel } from "@/components/sports/panel";
import { TeamAvatar } from "@/components/fixture/team-name";
import { cn } from "@/lib/utils";

export function HomeStandings({
  fixture,
  teamProfiles,
}: {
  fixture: LeagueFixtureData;
  teamProfiles: TeamProfile[];
}) {
  const rows = buildHomeStandingsRows(fixture);
  return (
    <SportsPanel
      title="Tabla de posiciones"
      action={<Trophy className="size-5 text-[var(--club-gold)]" aria-hidden />}
      subtitle={[fixture.selectedTournamentName, fixture.selectedCategoryName]
        .filter(Boolean)
        .join(" · ")}
    >
      {rows.length ? (
        <ol className="grid flex-1 gap-1">
          {rows.map((row) => {
            const club = row.isClub || areSameFixtureTeam(row.teamName, APP_TEAM_NAME);
            return (
              <li
                key={row.teamName}
                value={row.position}
                className={cn(
                  "flex items-center gap-2 rounded-xl px-2 py-2.5 text-sm",
                  club && "bg-secondary text-secondary-foreground font-bold",
                )}
              >
                <span className="w-5 shrink-0 text-center font-bold tabular-nums">
                  {row.position}
                </span>
                <TeamAvatar teamName={row.teamName} teamProfiles={teamProfiles} />
                <span className="min-w-0 flex-1">{row.teamName}</span>
                <strong className="shrink-0 tabular-nums">{row.points} pts</strong>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-muted-foreground text-sm">Sin tabla publicada.</p>
      )}
      {rows.length > 0 && (
        <Button className="mt-auto" variant="outline" size="sm" asChild>
          <Link href={buildFixtureHref(fixture, "posiciones", [], [])}>
            Ver tabla completa
          </Link>
        </Button>
      )}
    </SportsPanel>
  );
}

function buildHomeStandingsRows(fixture: LeagueFixtureData) {
  const topRows = fixture.standings.slice(0, 3);
  const clubStanding = fixture.clubStanding;

  if (!clubStanding || clubStanding.position <= 3) {
    return topRows;
  }

  return [...topRows, clubStanding];
}
