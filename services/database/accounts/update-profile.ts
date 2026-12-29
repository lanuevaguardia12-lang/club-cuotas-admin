import "server-only";
import type { UpdateAccountProfileInput } from "@/types/account";
import { findAccountProfile } from "@/services/database/accounts/read-profiles";
import { DirectoryStore } from "@/services/database/directory-store";
import { buildAccountProfileFromInput } from "@/services/database/records/accounts/profile";
import { invalidateAccountCache } from "@/services/database/records/shared/cache";
import { findPlayerDirectoryItemForUser } from "@/services/database/accounts/find-player";
import { logServerError } from "@/lib/log-server-error";
import { upsertPlayer } from "@/services/database/players/upsert-player";

/** Actualiza la cuenta sin reemplazar la contraseña y sincroniza la ficha de los jugadores. */
export async function updateAccountProfile(
  input: UpdateAccountProfileInput,
): Promise<void> {
  const existing = await findAccountProfile(input.userId, input.username);

  await new DirectoryStore().saveAccount(buildAccountProfileFromInput(input, existing));
  invalidateAccountCache();

  if (input.role === "player") {
    const existingPlayer = await findPlayerDirectoryItemForUser({
      id: input.userId,
      name: input.name,
      playerId: input.playerId ?? input.userId,
      role: input.role,
      username: input.username,
    }).catch((error) => {
      logServerError("account.directory_read_failed", error);
      return null;
    });

    if (existingPlayer) {
      await upsertPlayer({
        id: existingPlayer.id,
        birthDate: input.birthDate,
        category: existingPlayer.category,
        dni: input.dni,
        email: input.email,
        preferredFoot: input.preferredFoot,
        jerseyNumber: input.jerseyNumber,
        name: input.name,
        notes: existingPlayer.notes,
        phone: input.phone,
        position: input.position,
        profilePhotoDataUrl: input.profilePhotoDataUrl,
        secondPosition: input.secondPosition,
        status: existingPlayer.status,
      });
    }
  }
}
