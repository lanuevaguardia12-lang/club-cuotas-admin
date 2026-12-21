import {
  revalidateClubTag,
  invalidateFeeCalculatorCache,
  invalidatePlayerOfMatchCache,
} from "@/services/database/records/shared/cache";

/** Expire dependent views after commit. The calculator already covers cash flow and player profiles. */
export function invalidateAttendanceCache() {
  invalidateFeeCalculatorCache();
  revalidateClubTag("club:dashboard");
  invalidatePlayerOfMatchCache();
  revalidateClubTag("club:account-profile");
}
