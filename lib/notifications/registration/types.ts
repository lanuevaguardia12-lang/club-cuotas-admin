import "server-only";
import { type AuditActor } from "@/types/premium";
import { type LeagueFixtureMatch } from "@/types/fixture";

export interface SendCoachMatchRegistrationNotificationResult {
  coaches: number;
  failed: number;
  matchId: string;
  matchLabel: string;
  notificationRecordsFailed: number;
  reason?: "already-registered" | "no-played-match" | "registration-status-error";
  registered: boolean;
  sent: number;
  skipped: number;
  skippedAlreadyNotified: number;
  skippedNoSubscriptions: number;
}

export interface SendCoachMatchRegistrationNotificationInput {
  actor?: AuditActor;
  ignoreAlreadyNotified?: boolean;
  match: LeagueFixtureMatch;
  notificationDate?: string;
}
