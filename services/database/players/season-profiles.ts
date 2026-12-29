import "server-only";
import type { FeeReaders } from "@/services/database/fee-calculator/read-inputs";
import { readDashboardPeriods } from "@/services/database/dashboard/read-periods";
import { buildYearPeriods } from "@/lib/fee-calculator/build-year-periods";
import { buildPlayerFromFees } from "@/services/database/records/players/profile";
import { buildPlayerLookupKeys } from "@/services/database/players/identity";
import { buildPlayerProfileFromSeason } from "@/services/database/players/profile-from-season";

/** Conserva los jugadores históricos que solo figuran en las cuotas. */
export async function buildSeasonProfiles(readers: FeeReaders, year: number) {
  const { records, calculatorData, ledger } = await readDashboardPeriods(
    readers,
    buildYearPeriods(year),
  );
  const players = new Map(records.players.map((player) => [player.id, player]));
  for (const fee of records.fees) {
    if (!players.has(fee.playerId)) {
      const player = buildPlayerFromFees(fee.playerId, records.fees);
      if (player) players.set(player.id, player);
    }
  }
  // Store only finished profiles and lookup keys. Photos and repeated
  // calculator inputs do not belong in the shared financial snapshot.
  return [...players.values()].map((player) => ({
    lookupKeys: [
      ...buildPlayerLookupKeys(player.id, player.name, player.email, player.phone),
    ],
    profile: buildPlayerProfileFromSeason(
      player.id,
      year,
      records,
      calculatorData,
      ledger,
    ),
  }));
}
