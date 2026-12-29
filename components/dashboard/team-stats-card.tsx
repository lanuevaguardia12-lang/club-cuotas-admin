"use client";

import { useMemo, useState } from "react";
import { SportsPanel } from "@/components/sports/panel";
import { TeamResults } from "./team-results";
import { TeamBreakdown } from "./team-breakdown";
import styles from "./team-stats.module.css";
import { buildCompetitionOptions, filterMatches, buildTeamStats } from "@/lib/team-stats";
import type { LeagueFixtureMatch } from "@/types/fixture";

interface TeamStatsCardProps {
  matches: LeagueFixtureMatch[];
  selectedCompetitionKey: string;
  selectedYear: number;
  teamName: string;
}

export function TeamStatsCard({
  matches,
  selectedCompetitionKey,
  selectedYear,
  teamName,
}: TeamStatsCardProps) {
  const competitionOptions = useMemo(() => buildCompetitionOptions(matches), [matches]);
  const availableYears = useMemo(
    () =>
      Array.from(
        new Set(
          [selectedYear, ...competitionOptions.map((option) => option.year)].filter(
            Boolean,
          ),
        ),
      ).sort((left, right) => right - left),
    [competitionOptions, selectedYear],
  );
  const [yearFilter, setYearFilter] = useState(String(selectedYear || "all"));
  const [selectedCompetitionKeys, setSelectedCompetitionKeys] = useState<string[]>(
    selectedCompetitionKey ? [selectedCompetitionKey] : [],
  );
  const visibleCompetitionOptions = competitionOptions.filter(
    (option) => yearFilter === "all" || option.year === Number(yearFilter),
  );
  const filteredMatches = useMemo(
    () =>
      filterMatches({
        matches,
        selectedCompetitionKeys,
        teamName,
        yearFilter,
      }),
    [matches, selectedCompetitionKeys, teamName, yearFilter],
  );
  const stats = useMemo(
    () => buildTeamStats(filteredMatches, teamName),
    [filteredMatches, teamName],
  );

  return (
    <SportsPanel
      title="Estadísticas del equipo"
      action={
        <select
          aria-label="Año"
          className={styles.year}
          data-all={yearFilter === "all"}
          value={yearFilter}
          onChange={(event) => {
            setYearFilter(event.target.value);
            setSelectedCompetitionKeys([]);
          }}
        >
          {availableYears.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
          <option value="all">Todos los años</option>
        </select>
      }
      feature={
        <>
          <div className={styles.filters} role="group" aria-label="Competencias">
            <button
              type="button"
              aria-pressed={selectedCompetitionKeys.length === 0}
              onClick={() => setSelectedCompetitionKeys([])}
            >
              Todas
            </button>
            {visibleCompetitionOptions.map((option) => (
              <button
                key={option.key}
                type="button"
                aria-pressed={selectedCompetitionKeys.includes(option.key)}
                onClick={() =>
                  setSelectedCompetitionKeys((current) =>
                    current.includes(option.key)
                      ? current.filter((key) => key !== option.key)
                      : [...current, option.key],
                  )
                }
              >
                {option.label}
              </button>
            ))}
          </div>
          <TeamResults stats={stats} />
        </>
      }
    >
      {stats.played ? (
        <TeamBreakdown stats={stats} />
      ) : (
        <p className="text-muted-foreground text-sm">
          No hay partidos con resultado para el filtro seleccionado.
        </p>
      )}
      {stats.unreportedMatches > 0 && (
        <p role="status" className="text-muted-foreground text-sm">
          {stats.unreportedMatches === 1
            ? "Hay un partido anterior sin resultado publicado."
            : "Hay " +
              stats.unreportedMatches +
              " partidos anteriores sin resultado publicado."}{" "}
          Solo se cuentan los partidos con marcador disponible.
        </p>
      )}
    </SportsPanel>
  );
}
