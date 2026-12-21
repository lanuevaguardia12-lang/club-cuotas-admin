import "server-only";
import { logServerError } from "@/lib/log-server-error";
import { AsyncLocalStorage } from "node:async_hooks";
import { type LeagueSnapshot, type LeagueSnapshotCompetition } from "@/lib/league/types";
import { leagueRequests, fetchLeagueHtml } from "@/lib/league/http";
import { loadLeagueMetadata } from "@/lib/league/tournaments";
import { getClubCompetitionTargets } from "@/lib/league/competitions";
import { buildFixtureUrl } from "@/lib/league/config";
import { parseStandings } from "@/lib/league/parse-standings";
import { parseFixtureRounds } from "@/lib/league/parse-rounds";
import { enrichFixtureRoundsWithDetails } from "@/lib/league/match-details";

export const previousLeagueSnapshot = new AsyncLocalStorage<LeagueSnapshot | undefined>();

let snapshotInFlight: Promise<LeagueSnapshot> | undefined;

/** Comparte la actualización en curso y recupera competencias de la copia anterior ante fallas parciales. */
export async function loadLeagueSnapshot(): Promise<LeagueSnapshot> {
  if (snapshotInFlight) {
    return snapshotInFlight;
  }

  snapshotInFlight = leagueRequests.run(new Map(), async () => {
    const metadata = await loadLeagueMetadata();
    const previous = previousLeagueSnapshot.getStore();
    const targets = metadata.availableYears.flatMap((year) =>
      getClubCompetitionTargets(metadata.tournaments, year),
    );
    const results = await Promise.allSettled(
      targets.map(async (target): Promise<LeagueSnapshotCompetition> => {
        const html = await fetchLeagueHtml(
          buildFixtureUrl(target.category.id, target.tournament.id),
          { ajax: true },
        );
        const standings = parseStandings(html);
        const parsedRounds = parseFixtureRounds(html, target);
        const saved = previous?.competitions.find(
          (item) =>
            item.category.id === target.category.id &&
            item.tournament.id === target.tournament.id,
        );

        if (
          !standings.length &&
          !parsedRounds.length &&
          saved &&
          (saved.standings.length || saved.rounds.length)
        ) {
          throw new Error("La liga devolvio una competencia vacia.");
        }

        return {
          ...target,
          standings,
          rounds: await enrichFixtureRoundsWithDetails(parsedRounds),
        };
      }),
    );
    const competitions = results.flatMap((result, index) => {
      if (result.status === "fulfilled") return [result.value];
      const target = targets[index];
      const saved = previous?.competitions.find(
        (item) =>
          item.category.id === target.category.id &&
          item.tournament.id === target.tournament.id,
      );
      return saved ? [saved] : [];
    });
    const failures = results.filter((result) => result.status === "rejected");

    if (failures.length && failures.length < results.length) {
      logServerError("league.competition_failed", failures[0].reason);
    }
    if (failures.length === results.length) {
      const failure = failures[0];
      throw failure?.reason ?? new Error("No se pudo actualizar la liga.");
    }

    if (
      !competitions.some((item) => item.standings.length > 0 || item.rounds.length > 0)
    ) {
      throw new Error("La liga no devolvio competencias para actualizar.");
    }

    return {
      ...metadata,
      competitions,
      fetchedAt: new Date().toISOString(),
      unavailableCompetitionKeys: results.flatMap((result, index) =>
        result.status === "rejected"
          ? [`${targets[index].tournament.id}:${targets[index].category.id}`]
          : [],
      ),
      refreshError: failures.length
        ? `${failures.length === 1 ? "No se pudo actualizar una competencia" : `No se pudieron actualizar ${failures.length} competencias`}. Se conserva la informacion disponible; algunas estadisticas pueden estar incompletas.`
        : undefined,
    };
  });

  try {
    return await snapshotInFlight;
  } finally {
    snapshotInFlight = undefined;
  }
}
