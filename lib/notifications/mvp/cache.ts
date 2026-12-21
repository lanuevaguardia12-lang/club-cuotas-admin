import "server-only";
import { unstable_expireTag } from "next/cache";

export function expirePlayerOfMatchCache(registrationChanged = false) {
  try {
    unstable_expireTag("club:player-of-match");
    if (registrationChanged) {
      unstable_expireTag(
        "club:account-statistics",
        "club:fee-calculator",
        "club:player-profile",
      );
    }
  } catch {
    // Cache expiration is best-effort. Notification delivery should still run
    // in tests, scripts, or server contexts without a cache store.
  }
}
