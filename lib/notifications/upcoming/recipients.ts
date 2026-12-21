import "server-only";
import { type AuthRole, type AuthUser } from "@/types/auth";
import { type PushSubscriptionRecord } from "@/types/premium";
import {
  groupSubscriptionsByUser,
  groupSubscriptionsByPlayer,
  mergeSubscriptions,
} from "@/lib/notifications/subscriptions";

export interface UpcomingMatchNotificationRecipient {
  playerId?: string;
  role: AuthRole;
  userId: string;
  userName?: string;
  userSubscriptions: PushSubscriptionRecord[];
}

export function buildPlayerUpcomingMatchRecipients({
  subscriptions,
  targetPlayerId,
  users,
}: {
  subscriptions: PushSubscriptionRecord[];
  targetPlayerId?: string;
  users: AuthUser[];
}) {
  const coachUserIds = new Set(
    users.filter((user) => user.role === "coach").map((user) => user.id),
  );
  const playerUsers = users.filter(
    (user) =>
      user.role === "player" &&
      Boolean(user.playerId) &&
      (!targetPlayerId || user.playerId === targetPlayerId),
  );
  const playerSubscriptions = subscriptions.filter(
    (subscription) =>
      Boolean(subscription.playerId) &&
      !coachUserIds.has(subscription.userId) &&
      (!targetPlayerId || subscription.playerId === targetPlayerId),
  );
  const subscriptionsByUser = groupSubscriptionsByUser(playerSubscriptions);
  const subscriptionsByPlayer = groupSubscriptionsByPlayer(playerSubscriptions);
  const recipients = new Map<string, UpcomingMatchNotificationRecipient>();

  for (const [userId, userSubscriptions] of subscriptionsByUser) {
    const playerId = userSubscriptions[0]?.playerId;

    recipients.set(userId, {
      playerId,
      role: "player",
      userId,
      userSubscriptions,
    });
  }

  for (const user of playerUsers) {
    const userSubscriptions = mergeSubscriptions(
      recipients.get(user.id)?.userSubscriptions ?? [],
      subscriptionsByUser.get(user.id) ?? [],
      user.playerId ? (subscriptionsByPlayer.get(user.playerId) ?? []) : [],
    );

    recipients.set(user.id, {
      playerId: user.playerId,
      role: "player",
      userId: user.id,
      userName: user.name,
      userSubscriptions,
    });
  }

  return recipients;
}

export function buildCoachUpcomingMatchRecipients({
  subscriptions,
  users,
}: {
  subscriptions: PushSubscriptionRecord[];
  users: AuthUser[];
}) {
  const coachUsers = users.filter((user) => user.role === "coach");
  const coachUserIds = new Set(coachUsers.map((coach) => coach.id));
  const subscriptionsByUser = groupSubscriptionsByUser(
    subscriptions.filter((subscription) => coachUserIds.has(subscription.userId)),
  );
  const recipients = new Map<string, UpcomingMatchNotificationRecipient>();

  for (const coach of coachUsers) {
    recipients.set(coach.id, {
      playerId: coach.playerId,
      role: "coach",
      userId: coach.id,
      userName: coach.name,
      userSubscriptions: subscriptionsByUser.get(coach.id) ?? [],
    });
  }

  return recipients;
}
