import "server-only";
import { type AuthRole } from "@/types/auth";

export type PlayerOfMatchNotificationStage = "closing" | "midpoint" | "opening";

export type PlayerOfMatchNotificationStageInput = PlayerOfMatchNotificationStage | "auto";

export interface PlayerOfMatchNotificationDetail {
  alreadyVotedMatchIds: string[];
  eligibleMatchIds: string[];
  failed: number;
  failedMatchIds: string[];
  matchIds: string[];
  missingNotificationMatchIds: string[];
  notifiedMatchIds: string[];
  pendingMatches: number;
  playerId?: string;
  recentNotificationMatchIds: string[];
  reasons: string[];
  role?: AuthRole;
  sent: number;
  sentMatchIds: string[];
  skipped: number;
  skippedAlreadyNotifiedMatchIds: string[];
  subscriptionCount: number;
  userId: string;
  userName?: string;
}

export interface PlayerOfMatchNotificationReportItem {
  failed: number;
  matchIds: string[];
  notifiedMatchIds: string[];
  playerId?: string;
  reasons: string[];
  role?: AuthRole;
  sent: number;
  subscriptionCount: number;
  userId: string;
  userName?: string;
}

export interface PlayerOfMatchNotificationReport {
  dataErrors: PlayerOfMatchNotificationReportItem[];
  notEligible: PlayerOfMatchNotificationReportItem[];
  notifiedNoPending: PlayerOfMatchNotificationReportItem[];
  pendingAlreadyNotified: PlayerOfMatchNotificationReportItem[];
  pendingNoActiveSubscription: PlayerOfMatchNotificationReportItem[];
  pendingPushFailed: PlayerOfMatchNotificationReportItem[];
  pendingSentNow: PlayerOfMatchNotificationReportItem[];
  pendingWithoutNotification: PlayerOfMatchNotificationReportItem[];
  votedWithNotification: PlayerOfMatchNotificationReportItem[];
  votedWithoutNotification: PlayerOfMatchNotificationReportItem[];
}

export interface SendOpenPlayerOfMatchNotificationsResult {
  details?: PlayerOfMatchNotificationDetail[];
  failed: number;
  matches: number;
  notificationRecordsFailed: number;
  sent: number;
  skipped: number;
  skippedAlreadyNotified: number;
  skippedNoPendingMatches: number;
  skippedNoSubscriptions: number;
  report?: PlayerOfMatchNotificationReport;
  targetPlayerId?: string;
  targetUserId?: string;
  userDataFailed: number;
  users: number;
}
