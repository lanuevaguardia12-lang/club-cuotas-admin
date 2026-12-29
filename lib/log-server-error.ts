import "server-only";
import { randomUUID } from "node:crypto";

type ServerEvent =
  | "account.duplicate_check_failed"
  | "account.directory_read_failed"
  | "fee.historic_expenses_failed"
  | "coach.records_failed"
  | "dashboard.read_failed"
  | "player.season_failed"
  | "database.cache_invalidation_failed"
  | "notification.audit_failed"
  | "notification.record_failed"
  | "notification.history_failed"
  | "notification.cleanup_failed"
  | "notification.account_failed"
  | "notification.tracking_failed"
  | "notification.player_data_failed"
  | "notification.source_failed"
  | "fee.audit_failed"
  | "fee.calculation_failed"
  | "mvp.accounts_failed"
  | "mvp.ranking_story_failed"
  | "mvp.data_failed"
  | "mvp.fixture_failed"
  | "mvp.notification_failed"
  | "mvp.roster_failed"
  | "mvp.vote_write_failed"
  | "team.directory_read_failed"
  | "team.audit_failed"
  | "team.schedule_overrides_failed"
  | "match.save_failed"
  | "match.notification_failed"
  | "match.revalidation_failed"
  | "player.account_photos_failed"
  | "player.photo_sync_failed"
  | "player.audit_failed"
  | "player.directory_read_failed"
  | "player.sports_profile_failed"
  | "account.attendance_snapshot_failed"
  | "cash-flow.read_failed"
  | "cash-flow.audit_failed"
  | "cash-flow.refresh_failed"
  | "cash-flow.player_expense_failed"
  | "cash-flow.save_failed"
  | "cash-flow.delete_failed"
  | "fixture.match_lookup_failed"
  | "fixture.coach_notification_failed"
  | "public.sports_failed"
  | "league.competition_failed"
  | "league.details_failed"
  | "league.year_matches_failed"
  | "league.refresh_failed"
  | "player-payment.recovery_failed"
  | "player-payment.refresh_failed"
  | "player-payment.register_failed"
  | "player-payment.statement_failed"
  | "player-payment.history_failed"
  | "player-payment.settings_failed"
  | "player-payment.quote_failed"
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
