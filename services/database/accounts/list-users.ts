import "server-only";
import type { AccountUser } from "@/types/account";
import { readAccountProfiles } from "@/services/database/accounts/read-profiles";

/** Devuelve únicamente los campos visibles del directorio de cuentas. */
export async function getAccountUsers(): Promise<AccountUser[]> {
  const profiles = await readAccountProfiles();

  return profiles.map((profile) => ({
    userId: profile.userId,
    username: profile.username,
    role: profile.role,
    playerId: profile.playerId,
    name: profile.name,
    birthDate: profile.birthDate,
    email: profile.email,
    phone: profile.phone,
    profilePhotoDataUrl: profile.profilePhotoDataUrl,
    memberNumber: profile.memberNumber,
    hasPassword: Boolean(profile.passwordHash),
    passwordUpdatedAt: profile.passwordUpdatedAt,
    updatedAt: profile.updatedAt,
    source: "database",
  }));
}
