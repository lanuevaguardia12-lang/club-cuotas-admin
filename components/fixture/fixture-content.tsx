import { type FixtureContentProps } from "@/components/fixture/fixture-props";
import { normalizeFixtureTab } from "@/lib/fixture/navigation";
import { cn } from "@/lib/utils";
import { FixtureTabNav } from "@/components/fixture/tab-nav";
import { AlertTriangle } from "lucide-react";
import { SummaryTab } from "@/components/fixture/summary";
import { StandingsTable } from "@/components/fixture/standings-table";
import { ScorersTable } from "@/components/fixture/scorers-table";
import { LeastBeatenTable } from "@/components/fixture/least-beaten-table";
import { getLeastBeatenRows } from "@/lib/fixture/rankings";
import { FixtureRounds } from "@/components/fixture/rounds";

export function FixtureContent({
  activeTab,
  canManage = false,
  canRegisterPlayers = false,
  canShareAlternateResultFormats = false,
  canUploadMedia = false,
  coachName = "",
  data,
  playerOptions = [],
  selectedRoundKeys = [],
  selectedTeamNames = [],
  teamProfiles = [],
}: FixtureContentProps) {
  const tab = normalizeFixtureTab(activeTab);
  const hasPublishedResults = data.matches.some((match) => match.status === "played");

  return (
    <div className={cn("grid min-w-0", tab === "posiciones" ? "gap-3" : "gap-6")}>
      <FixtureTabNav
        data={data}
        activeTab={tab}
        selectedRoundKeys={selectedRoundKeys}
        selectedTeamNames={selectedTeamNames}
      />

      {data.source.status === "error" ? (
        <section className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
          {data.source.message}
        </section>
      ) : null}

      {!hasPublishedResults && data.matches.length > 0 ? (
        <section className="border-border bg-card flex min-w-0 gap-3 rounded-lg border p-4 text-sm">
          <AlertTriangle className="text-muted-foreground mt-0.5 size-4 shrink-0" />
          <p className="text-muted-foreground min-w-0 break-words">
            La liga no esta publicando resultados por partido para esta categoria. La
            tabla puede estar actualizada aunque las tarjetas del fixture figuren sin
            resultado.
          </p>
        </section>
      ) : null}

      {tab === "resumen" ? (
        <SummaryTab
          canShareAlternateResultFormats={canShareAlternateResultFormats}
          data={data}
          teamProfiles={teamProfiles}
        />
      ) : null}
      {tab === "posiciones" ? (
        <StandingsTable data={data} teamProfiles={teamProfiles} />
      ) : null}
      {tab === "goleadores" ? (
        <ScorersTable data={data} rows={data.scorers} teamProfiles={teamProfiles} />
      ) : null}
      {tab === "valla" ? (
        <LeastBeatenTable
          data={data}
          rows={getLeastBeatenRows(data.standings)}
          teamProfiles={teamProfiles}
        />
      ) : null}
      {tab === "fixture" ? (
        <FixtureRounds
          canManage={canManage}
          canRegisterPlayers={canRegisterPlayers}
          canShareAlternateResultFormats={canShareAlternateResultFormats}
          canUploadMedia={canUploadMedia}
          coachName={coachName}
          data={data}
          playerOptions={playerOptions}
          rounds={data.rounds}
          selectedRoundKeys={selectedRoundKeys}
          selectedTeamNames={selectedTeamNames}
          teamProfiles={teamProfiles}
        />
      ) : null}
    </div>
  );
}
