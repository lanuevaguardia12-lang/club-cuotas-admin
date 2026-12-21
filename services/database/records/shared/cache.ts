import "server-only";
import { inFinanceTransaction } from "@/services/database/finance-store";
import { unstable_expireTag } from "next/cache";
import { logServerError } from "@/lib/log-server-error";

export function revalidateClubTag(tag: string) {
  if (inFinanceTransaction()) return;
  try {
    unstable_expireTag(tag);
  } catch (error) {
    // La escritura ya se confirmó. Un fallo de caché no debe repetirla.
    logServerError("database.cache_invalidation_failed", error);
  }
}

export const DEFAULT_CACHE_TTL_SECONDS = 300;

export const DEFAULT_PAYMENT_CACHE_TTL_SECONDS = 60;

export function invalidateDashboardCache() {
  revalidateClubTag("club:dashboard");
  revalidateClubTag("club:player-profile");
}

export function invalidateAccountCache() {
  revalidateClubTag("club:accounts");
}

export function invalidatePremiumCache() {
  revalidateClubTag("club:premium");
  revalidateClubTag("club:notifications");
}

export function invalidatePlayersCache() {
  revalidateClubTag("club:players");
  revalidateClubTag("club:dashboard");
  revalidateClubTag("club:fee-calculator");
  revalidateClubTag("club:player-profile");
  revalidateClubTag("club:cash-flow");
}

export function invalidateTeamsCache() {
  revalidateClubTag("club:teams");
  revalidateClubTag("club:fixture");
}

export function invalidateFeeCalculatorCache() {
  revalidateClubTag("club:fee-calculator");
  revalidateClubTag("club:player-profile");
  revalidateClubTag("club:cash-flow");
}

export function invalidateCashFlowCache() {
  revalidateClubTag("club:cash-flow");
}

export function invalidatePlayerOfMatchCache() {
  revalidateClubTag("club:player-of-match");
  revalidateClubTag("club:account-statistics");
}

export function invalidateFixtureCache() {
  revalidateClubTag("club:fixture");
}
