import type { AccountUser } from "@/types/account";
import type { PlayerDirectoryItem } from "@/types/players";

function normalizeLookup(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Keep the original account order even when the name and ID match different accounts. */
export function indexPlayerAccounts(accounts: AccountUser[]) {
  const index = new Map<string, { account: AccountUser; order: number }>();
  accounts.forEach((account, order) => {
    if (account.role !== "player") return;
    for (const field of [
      account.playerId,
      account.userId,
      account.username,
      account.name,
    ]) {
      const key = normalizeLookup(field ?? "");
      if (key && !index.has(key)) index.set(key, { account, order });
    }
  });

  return (id: string | undefined, name: string) => {
    const byId = index.get(normalizeLookup(id ?? ""));
    const byName = index.get(normalizeLookup(name));
    if (!byId || (byName && byName.order < byId.order)) return byName?.account;
    return byId.account;
  };
}

/** Add only missing photos so each image is serialized once for the client. */
export function withPlayerPhotos(
  players: PlayerDirectoryItem[],
  accounts: AccountUser[],
) {
  const lookup = indexPlayerAccounts(
    accounts.filter((account) => account.profilePhotoDataUrl),
  );
  return players.map((player) => {
    if (player.profilePhotoDataUrl) return player;
    const photo = lookup(player.id, player.name)?.profilePhotoDataUrl;
    return photo ? { ...player, profilePhotoDataUrl: photo } : player;
  });
}
