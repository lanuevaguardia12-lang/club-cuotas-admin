import "server-only";
import { randomUUID } from "node:crypto";

type ServerEvent =
  | "player.sports_profile_failed"
  | "account.attendance_snapshot_failed"
  | "cash-flow.save_failed"
  | "cash-flow.delete_failed"
  | "fixture.match_lookup_failed"
  | "fixture.coach_notification_failed"
  | "league.refresh_failed"
  | "player-payment.receipt_cleanup_failed"
  | "player-payment.receipt_read_failed"
  | "whatsapp.reminders_failed";

/** Correlates a failure with its public reference without recording request data. */
export function logServerError(event: ServerEvent, error: unknown) {
  const reference = randomUUID().slice(0, 8);
  const code =
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof error.code === "string" &&
    /^[A-Z0-9_]{1,40}$/.test(error.code)
      ? error.code
      : "UNEXPECTED";
  console.error(event, { reference, code });
  return reference;
}
