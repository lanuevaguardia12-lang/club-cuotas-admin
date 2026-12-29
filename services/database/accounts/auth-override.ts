import "server-only";
import type { AccountAuthOverride } from "@/types/account";
import {
  findAccountProfile,
  readAccountProfiles,
} from "@/services/database/accounts/read-profiles";
import type { AccountProfileRecord } from "@/services/database/records/accounts/profile";

export async function getAccountAuthOverride(
  userId: string,
  username: string,
): Promise<AccountAuthOverride | null> {
  const account = await findAccountProfile(userId, username);

  return toAuthOverride(account);
}

export async function getAccountAuthByUsername(
  username: string,
): Promise<AccountAuthOverride | null> {
  const normalizedUsername = username.trim().toLowerCase();
  const profiles = await readAccountProfiles();
  const account = profiles.find(
    (profile) => profile.username.toLowerCase() === normalizedUsername,
  );

  return toAuthOverride(account);
}

function toAuthOverride(
  account: AccountProfileRecord | undefined,
): AccountAuthOverride | null {
  if (!account) {
    return null;
  }

  return {
    userId: account.userId,
    username: account.username,
    name: account.name || undefined,
    role: account.role,
    playerId: account.playerId,
    passwordHash: account.passwordHash || undefined,
  };
}
