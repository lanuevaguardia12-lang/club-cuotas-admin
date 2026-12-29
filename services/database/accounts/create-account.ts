import "server-only";
import { logServerError } from "@/lib/log-server-error";
import type { CreateAccountUserInput, CreateFanAccountInput } from "@/types/account";
import { findAccountProfile } from "@/services/database/accounts/read-profiles";
import { DataServiceError } from "@/services/data-service-error";
import { DirectoryStore } from "@/services/database/directory-store";
import { invalidateAccountCache } from "@/services/database/records/shared/cache";

/** Comprueba duplicados antes de insertar. La base de datos también exige una cuenta única. */
export async function createAccountUser(input: CreateAccountUserInput): Promise<void> {
  const existing = await findAccountProfile(input.userId, input.username).catch(
    (error) => {
      logServerError("account.duplicate_check_failed", error);
      throw error;
    },
  );
  if (existing) {
    throw new DataServiceError("Ya existe una cuenta con ese usuario.", "DATABASE_ERROR");
  }

  const now = new Date().toISOString();

  await new DirectoryStore().saveAccount(
    {
      userId: input.userId,
      username: input.username,
      role: input.role,
      ...(input.playerId !== undefined ? { playerId: input.playerId } : {}),
      name: input.name,
      birthDate: input.birthDate ?? "",
      email: input.email ?? "",
      phone: input.phone ?? "",
      profilePhotoDataUrl: "",
      passwordHash: input.passwordHash,
      passwordUpdatedAt: now,
      updatedAt: now,
    },
    true,
  );
  invalidateAccountCache();
}

export function createFanAccount(input: CreateFanAccountInput) {
  return createAccountUser({
    userId: input.userId,
    username: input.username,
    name: input.name,
    birthDate: input.birthDate,
    passwordHash: input.passwordHash,
    role: "fan",
  });
}
