import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";
import { type LeagueSnapshot } from "@/lib/league/types";
import { unstable_cache, unstable_expireTag } from "next/cache";
import { loadLeagueSnapshot, previousLeagueSnapshot } from "@/lib/league/load-snapshot";
import { LEAGUE_CACHE_TAG } from "@/lib/league/config";
import { getLeagueRefreshSlot } from "@/lib/league-refresh-schedule";
import { FALLBACK_TOURNAMENTS } from "@/lib/league/fallback-tournaments";
import { getAvailableYears } from "@/lib/league/competitions";

const leagueSnapshotContext = new AsyncLocalStorage<LeagueSnapshot>();

const cachedSnapshotOnly = new AsyncLocalStorage<boolean>();

// Each scheduled window has one persistent entry. A failed refresh is recorded
// too, so navigation does not keep retrying the upstream service after a failure.
function readScheduledLeagueSnapshot(slot: string) {
  const read = unstable_cache(
    async (): Promise<{ snapshot?: LeagueSnapshot; error?: string }> => {
      if (cachedSnapshotOnly.getStore()) {
        throw new Error(`No hay una copia previa de la liga para ${slot}.`);
      }
      try {
        return { snapshot: await loadLeagueSnapshot() };
      } catch (error) {
        return {
          error: error instanceof Error ? error.message : "No se pudo leer la liga.",
        };
      }
    },
    ["league-fixture-scheduled-snapshot-v5", slot],
    { revalidate: false, tags: [`${LEAGUE_CACHE_TAG}:${slot}`] },
  );
  return read();
}

export async function readLeagueSnapshot(): Promise<LeagueSnapshot> {
  const contextualSnapshot = leagueSnapshotContext.getStore();
  if (contextualSnapshot) return contextualSnapshot;

  const slot = getLeagueRefreshSlot();
  const current = await cachedSnapshotOnly
    .run(true, () => readScheduledLeagueSnapshot(slot))
    .catch(() => null);
  if (current?.snapshot) return current.snapshot;

  // Failed windows never replace a successful snapshot. Look up previous
  // entries without contacting the league if those entries were never filled.
  const saved = await findPreviousLeagueSnapshot(slot);
  if (saved) return { ...saved, refreshError: current?.error ?? saved.refreshError };

  // Bootstrap only when no saved snapshot exists. Once populated, visitors
  // keep the last copy even while a scheduled refresh is late or still running.
  const initial = current ?? (await readScheduledLeagueSnapshot(getLeagueRefreshSlot()));
  if (initial.snapshot) return initial.snapshot;
  throw new Error(initial.error ?? "No hay una copia disponible de la liga.");
}

async function findPreviousLeagueSnapshot(slot: string) {
  for (let previous = 0; previous < 6; previous += 1) {
    slot = getLeagueRefreshSlot(new Date(new Date(slot).getTime() - 1));
    const saved = await cachedSnapshotOnly
      .run(true, () => readScheduledLeagueSnapshot(slot))
      .catch(() => null);
    if (saved?.snapshot) return saved.snapshot;
  }
  return undefined;
}

// Next bypasses nested unstable_cache calls. Resolve the league snapshot before
// entering an account cache, then share it with nested attendance/MVP helpers.
export async function withLeagueSnapshot<T>(
  work: (revision: string) => Promise<T>,
): Promise<T> {
  const snapshot = await readLeagueSnapshot().catch((error): LeagueSnapshot => ({
    // League availability must never hide the user's contact/profile data.
    // Sheet-based attendance and voting still work with an empty league view.
    fetchedAt: getLeagueRefreshSlot(),
    tournaments: FALLBACK_TOURNAMENTS,
    availableYears: getAvailableYears(FALLBACK_TOURNAMENTS),
    competitions: [],
    refreshError: error instanceof Error ? error.message : "Liga no disponible.",
  }));
  return leagueSnapshotContext.run(snapshot, () => work(snapshot.fetchedAt));
}

export async function refreshLeagueFixtureCache() {
  const slot = getLeagueRefreshSlot();
  // A visitor may have populated this window before the scheduled refresh.
  // Drop that entry so this cron execution always checks the upstream league.
  unstable_expireTag(`${LEAGUE_CACHE_TAG}:${slot}`);
  // Resolve the previous copy outside unstable_cache: nested cache reads bypass
  // saved entries in Next and would otherwise contact the league again.
  const previous = await findPreviousLeagueSnapshot(slot);
  const result = await previousLeagueSnapshot.run(previous, () =>
    readScheduledLeagueSnapshot(slot),
  );
  if (!result.snapshot) throw new Error(result.error ?? "No se pudo actualizar la liga.");
  const snapshot = result.snapshot;

  return {
    competitions: snapshot.competitions.length,
    fetchedAt: snapshot.fetchedAt,
    years: snapshot.availableYears,
    warning: snapshot.refreshError,
  };
}
