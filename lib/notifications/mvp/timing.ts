import "server-only";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import {
  type PlayerOfMatchNotificationStageInput,
  type PlayerOfMatchNotificationStage,
} from "@/lib/notifications/mvp/types";

const CLOSING_REMINDER_WINDOW_MS = 2 * 60 * 60 * 1000;

export function isMatchDateReached(value: string) {
  if (!value) {
    return true;
  }

  const normalized = value.includes("T")
    ? value
    : value.includes(" ")
      ? value.replace(" ", "T")
      : `${value}T00:00:00-03:00`;
  const date = new Date(normalized);

  return Number.isNaN(date.getTime()) || date.getTime() <= Date.now();
}

export function isEligiblePlayerOfMatchReminderMatch(match: PlayerOfMatchMatch) {
  return (
    match.players.length >= 2 &&
    match.votingStatus === "open" &&
    isMatchDateReached(match.date)
  );
}

export function resolveNotificationStage(
  match: PlayerOfMatchMatch,
  trigger: "cron" | "match-update" | "match-registration" | "manual",
  requestedStage?: PlayerOfMatchNotificationStageInput,
): PlayerOfMatchNotificationStage | undefined {
  if (requestedStage && requestedStage !== "auto") {
    return isNotificationStageDue(match, requestedStage) ? requestedStage : undefined;
  }

  if (
    trigger === "match-registration" ||
    trigger === "match-update" ||
    trigger === "manual"
  ) {
    return "opening";
  }

  return getAutomaticNotificationStage(match);
}

function getAutomaticNotificationStage(
  match: PlayerOfMatchMatch,
): PlayerOfMatchNotificationStage | undefined {
  if (isNotificationStageDue(match, "closing")) {
    return "closing";
  }

  if (isNotificationStageDue(match, "midpoint")) {
    return "midpoint";
  }

  if (isNotificationStageDue(match, "opening")) {
    return "opening";
  }

  return undefined;
}

function isNotificationStageDue(
  match: PlayerOfMatchMatch,
  stage: PlayerOfMatchNotificationStage,
) {
  const now = Date.now();
  const startsAt = getTimestamp(match.votingStartsAt);
  const endsAt = getTimestamp(match.votingEndsAt);

  if (
    match.votingStatus !== "open" ||
    startsAt <= 0 ||
    endsAt <= 0 ||
    now < startsAt ||
    now > endsAt
  ) {
    return false;
  }

  const closingStartsAt = endsAt - CLOSING_REMINDER_WINDOW_MS;
  const midpointAt = startsAt + (endsAt - startsAt) / 2;

  if (stage === "closing") {
    return now >= closingStartsAt;
  }

  if (stage === "midpoint") {
    return now >= midpointAt && now < closingStartsAt;
  }

  return now < midpointAt;
}

export function getTimestamp(value: string) {
  const timestamp = new Date(value).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
}
