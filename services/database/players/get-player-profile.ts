import "server-only";
import type { FeeReaders } from "@/services/database/fee-calculator/read-inputs";
import { unstable_cache } from "next/cache";
import { buildSeasonProfiles } from "@/services/database/players/season-profiles";
import { getProfileCacheIdentity } from "@/services/database/profile-cache-identity";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import { buildPlayerLookupKeys } from "@/services/database/players/identity";
import { logServerError } from "@/lib/log-server-error";

/** La caché de temporada se comparte por año. Se devuelve solo el perfil solicitado. */
export async function getPlayerProfile(
  readers: FeeReaders,
  playerId: string,
  year = new Date().getFullYear(),
) {
  try {
    const profiles = await unstable_cache(
      () => buildSeasonProfiles(readers, year),
      [
        "club-player-season-v6",
        ...getProfileCacheIdentity(),
        String(year),
        getCurrentPeriod(),
      ],
      {
        revalidate: false,
        tags: [
          "club:player-profile",
          "club:dashboard",
          "club:players",
          "club:fee-calculator",
        ],
      },
    )();

    const lookupKeys = buildPlayerLookupKeys(playerId);
    return (
      profiles.find((item) => item.lookupKeys.some((key) => lookupKeys.has(key)))
        ?.profile ?? null
    );
  } catch (error) {
    logServerError("player.season_failed", error);
    return null;
  }
}
