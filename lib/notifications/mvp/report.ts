import "server-only";
import {
  type PlayerOfMatchNotificationDetail,
  type PlayerOfMatchNotificationReport,
  type PlayerOfMatchNotificationReportItem,
} from "@/lib/notifications/mvp/types";

export function buildPlayerOfMatchNotificationReport(
  details: PlayerOfMatchNotificationDetail[],
): PlayerOfMatchNotificationReport {
  const report: PlayerOfMatchNotificationReport = {
    dataErrors: [],
    notEligible: [],
    notifiedNoPending: [],
    pendingAlreadyNotified: [],
    pendingNoActiveSubscription: [],
    pendingPushFailed: [],
    pendingSentNow: [],
    pendingWithoutNotification: [],
    votedWithNotification: [],
    votedWithoutNotification: [],
  };

  for (const detail of details) {
    if (detail.reasons.includes("user-data-failed")) {
      report.dataErrors.push(createReportItem(detail, []));
    }

    const votedWithNotification = detail.alreadyVotedMatchIds.filter((matchId) =>
      detail.notifiedMatchIds.includes(matchId),
    );
    const votedWithoutNotification = detail.alreadyVotedMatchIds.filter(
      (matchId) => !detail.notifiedMatchIds.includes(matchId),
    );

    if (votedWithNotification.length > 0) {
      report.votedWithNotification.push(createReportItem(detail, votedWithNotification));
    }

    if (votedWithoutNotification.length > 0) {
      report.votedWithoutNotification.push(
        createReportItem(detail, votedWithoutNotification),
      );
    }

    if (detail.matchIds.length > 0 && detail.subscriptionCount === 0) {
      report.pendingNoActiveSubscription.push(createReportItem(detail, detail.matchIds));
    }

    if (detail.failedMatchIds.length > 0) {
      report.pendingPushFailed.push(createReportItem(detail, detail.failedMatchIds));
    }

    if (detail.sentMatchIds.length > 0) {
      report.pendingSentNow.push(createReportItem(detail, detail.sentMatchIds));
    }

    if (detail.skippedAlreadyNotifiedMatchIds.length > 0) {
      report.pendingAlreadyNotified.push(
        createReportItem(detail, detail.skippedAlreadyNotifiedMatchIds),
      );
    }

    const pendingWithoutNotification = detail.matchIds.filter(
      (matchId) =>
        !detail.notifiedMatchIds.includes(matchId) &&
        !detail.sentMatchIds.includes(matchId) &&
        !detail.failedMatchIds.includes(matchId) &&
        detail.subscriptionCount > 0,
    );

    if (pendingWithoutNotification.length > 0) {
      report.pendingWithoutNotification.push(
        createReportItem(detail, pendingWithoutNotification),
      );
    }

    if (
      detail.eligibleMatchIds.length === 0 &&
      !detail.reasons.includes("user-data-failed")
    ) {
      if (detail.notifiedMatchIds.length > 0) {
        report.notifiedNoPending.push(createReportItem(detail, detail.notifiedMatchIds));
      } else {
        report.notEligible.push(createReportItem(detail, []));
      }
    }
  }

  return report;
}

function createReportItem(
  detail: PlayerOfMatchNotificationDetail,
  matchIds: string[],
): PlayerOfMatchNotificationReportItem {
  return {
    failed: detail.failed,
    matchIds,
    notifiedMatchIds: detail.notifiedMatchIds,
    playerId: detail.playerId,
    reasons: detail.reasons,
    role: detail.role,
    sent: detail.sent,
    subscriptionCount: detail.subscriptionCount,
    userId: detail.userId,
    userName: detail.userName,
  };
}

export function summarizeNotificationReport(report: PlayerOfMatchNotificationReport) {
  return Object.fromEntries(
    Object.entries(report).map(([key, rows]) => [key, rows.length]),
  );
}
