import "server-only";
import { DirectoryStore } from "@/services/database/directory-store";

export function readAccountProfiles() {
  return new DirectoryStore().list("accounts");
}

export async function findAccountProfile(userId: string, username: string) {
  const profiles = await readAccountProfiles();
  const normalizedUsername = username.toLowerCase();

  return profiles.find(
    (profile) =>
      profile.userId === userId || profile.username.toLowerCase() === normalizedUsername,
  );
}
