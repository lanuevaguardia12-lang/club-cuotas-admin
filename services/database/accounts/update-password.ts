import "server-only";
import type { UpdateAccountPasswordInput } from "@/types/account";
import { findAccountProfile } from "@/services/database/accounts/read-profiles";
import { DirectoryStore } from "@/services/database/directory-store";
import { invalidateAccountCache } from "@/services/database/records/shared/cache";

export async function updateAccountPassword(
  input: UpdateAccountPasswordInput,
): Promise<void> {
  const existing = await findAccountProfile(input.userId, input.username);
  const now = new Date().toISOString();

  await new DirectoryStore().saveAccount({
    userId: input.userId,
    username: input.username,
    role: existing?.role ?? input.role,
    playerId: existing?.playerId,
    name: existing?.name || input.name,
    birthDate: existing?.birthDate ?? "",
    email: existing?.email ?? "",
    phone: existing?.phone ?? "",
    profilePhotoDataUrl: existing?.profilePhotoDataUrl ?? "",
    passwordHash: input.passwordHash,
    passwordUpdatedAt: now,
    updatedAt: existing?.updatedAt || now,
  });
  invalidateAccountCache();
}
