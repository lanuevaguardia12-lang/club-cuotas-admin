import "server-only";
import { getFixtureDataWithOverrides } from "@/lib/notifications/fixture";
import { systemAuditActor } from "@/lib/audit";
import { type AuditActor } from "@/types/premium";
import { type SendCoachMatchRegistrationNotificationResult } from "@/lib/notifications/registration/types";
import { getDataService } from "@/services/data-service";
import {
  findLatestPlayedClubMatch,
  getFixtureMatchRegistrationStatus,
} from "@/lib/notifications/registration/fixture";
import {
  recordMatchRegistrationCronAudit,
  buildEmptyResult,
} from "@/lib/notifications/registration/audit";
import { formatMatchLabel } from "@/lib/notifications/registration/references";
import { sendCoachMatchRegistrationNotification } from "@/lib/notifications/registration/send";
import { getArgentinaDateIso } from "@/lib/notifications/date";
export { sendCoachMatchRegistrationNotification } from "@/lib/notifications/registration/send";
export { type SendCoachMatchRegistrationNotificationResult } from "@/lib/notifications/registration/types";

export async function sendLatestCoachMatchRegistrationReminder({
  actor = systemAuditActor,
  ignoreAlreadyNotified = false,
}: {
  actor?: AuditActor;
  ignoreAlreadyNotified?: boolean;
} = {}): Promise<SendCoachMatchRegistrationNotificationResult> {
  const dataService = getDataService();
  const fixture = await getFixtureDataWithOverrides(dataService);
  const match = findLatestPlayedClubMatch(fixture);

  if (!match) {
    await recordMatchRegistrationCronAudit({
      actor,
      matchId: "",
      matchLabel: "",
      reason: "no-played-match",
      registered: false,
    });

    return buildEmptyResult({
      matchId: "",
      matchLabel: "",
      reason: "no-played-match",
      registered: false,
    });
  }

  const registrationStatus = await getFixtureMatchRegistrationStatus(dataService, match);
  const matchLabel = formatMatchLabel(match);

  if (registrationStatus === "error") {
    await recordMatchRegistrationCronAudit({
      actor,
      matchId: match.id,
      matchLabel,
      reason: "registration-status-error",
      registered: false,
    });

    return buildEmptyResult({
      matchId: match.id,
      matchLabel,
      reason: "registration-status-error",
      registered: false,
    });
  }

  if (registrationStatus === "registered") {
    await recordMatchRegistrationCronAudit({
      actor,
      matchId: match.id,
      matchLabel,
      reason: "already-registered",
      registered: true,
    });

    return buildEmptyResult({
      matchId: match.id,
      matchLabel,
      reason: "already-registered",
      registered: true,
    });
  }

  return sendCoachMatchRegistrationNotification({
    actor,
    ignoreAlreadyNotified,
    match,
    notificationDate: getArgentinaDateIso(),
  });
}
