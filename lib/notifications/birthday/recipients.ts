import "server-only";
import { type AuthRole } from "@/types/auth";
import { type PushSubscriptionRecord } from "@/types/premium";
import { type AccountUser } from "@/types/account";
import { type BirthdayPerson } from "@/lib/notifications/birthday/people";
import { type PlayerDirectoryItem } from "@/types/players";
import { groupSubscriptionsByUser } from "@/lib/notifications/subscriptions";

interface BirthdayRecipient {
  name: string;
  userId: string;
  playerId?: string;
  personId: string;
  role: AuthRole;
  subscriptions: PushSubscriptionRecord[];
}

export function groupRecipientsByUser({
  accountUsers,
  people,
  players,
  subscriptions,
}: {
  accountUsers: AccountUser[];
  people: BirthdayPerson[];
  players: PlayerDirectoryItem[];
  subscriptions: PushSubscriptionRecord[];
}) {
  const accountsByUserId = new Map(
    accountUsers.map((account) => [account.userId, account]),
  );
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const inactivePlayerIds = new Set(
    players.filter((player) => player.status === "inactive").map((player) => player.id),
  );
  const subscriptionsByUser = groupSubscriptionsByUser(subscriptions);
  const recipients = new Map<string, BirthdayRecipient>();

  for (const account of accountUsers) {
    if (account.role === "admin") {
      continue;
    }

    if (account.playerId && inactivePlayerIds.has(account.playerId)) {
      continue;
    }

    const personId = account.playerId || account.userId;
    const person = peopleById.get(personId);

    recipients.set(account.userId, {
      name: account.name || person?.name || account.username,
      userId: account.userId,
      playerId: account.playerId || person?.playerId,
      personId,
      role: account.role,
      subscriptions: subscriptionsByUser.get(account.userId) ?? [],
    });
  }

  for (const subscription of subscriptions) {
    const account = accountsByUserId.get(subscription.userId);

    if (account?.role === "admin") {
      continue;
    }

    const personId = subscription.playerId || account?.playerId || account?.userId;

    if (!personId) {
      continue;
    }

    if (subscription.playerId && inactivePlayerIds.has(subscription.playerId)) {
      continue;
    }

    const person = peopleById.get(personId);
    const role = account?.role ?? person?.role ?? "player";
    const current = recipients.get(subscription.userId) ?? {
      name: account?.name || person?.name || account?.username || subscription.userId,
      userId: subscription.userId,
      playerId: subscription.playerId || account?.playerId || person?.playerId,
      personId,
      role,
      subscriptions: [],
    };

    if (
      !current.subscriptions.some(
        (candidate) => candidate.endpoint === subscription.endpoint,
      )
    ) {
      current.subscriptions.push(subscription);
    }

    recipients.set(subscription.userId, current);
  }

  return recipients;
}

export function isSamePerson(recipient: BirthdayRecipient, person: BirthdayPerson) {
  return (
    recipient.personId === person.id ||
    recipient.userId === person.userId ||
    Boolean(recipient.playerId && recipient.playerId === person.playerId)
  );
}
