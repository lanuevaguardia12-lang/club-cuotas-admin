import { unstable_cache } from "next/cache";
import { LEAGUE_CACHE_TAG, withLeagueSnapshot } from "@/lib/league-fixture";
import type { AccountProfileData } from "@/types/account";
import type { AuthUser } from "@/types/auth";
import { buildAccountProfile } from "@/services/database/records/accounts/profile";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import { normalizeDatabaseError } from "@/services/database/records/shared/database-error";
import { getProfileCacheIdentity } from "@/services/database/profile-cache-identity";

/** Load the cached profile, falling back to session data when a source fails. */
export async function getCachedAccountProfile(
  user: AuthUser,
  load: (user: AuthUser) => Promise<AccountProfileData>,
): Promise<AccountProfileData> {
  try {
    const loadProfile = (leagueRevision = "") =>
      unstable_cache(
        load,
        [
          "club-account-profile-v5",
          ...getProfileCacheIdentity(),
          getCurrentPeriod(),
          leagueRevision,
        ],
        {
          revalidate: false,
          tags: [
            "club:account-profile",
            "club:accounts",
            "club:players",
            "club:account-statistics",
            LEAGUE_CACHE_TAG,
          ],
        },
      )(user);
    return await (user.role === "player"
      ? withLeagueSnapshot(loadProfile)
      : loadProfile());
  } catch (error) {
    const serviceError = normalizeDatabaseError(error);
    return {
      profile: buildAccountProfile(user),
      source: {
        provider: "postgresql" as const,
        status: "error" as const,
        message: serviceError.message,
        cachedAt: new Date().toISOString(),
        revalidateSeconds: 0,
      },
    };
  }
}
