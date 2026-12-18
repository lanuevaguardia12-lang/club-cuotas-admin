import { logServerError } from "@/lib/log-server-error";
import { indexPlayerAccounts } from "@/lib/players/player-accounts";
import type { IDataService } from "@/services/IDataService";

/** A failed account sync must not report a committed directory write as failed. */
export async function syncPlayerAccountPhoto(
  dataService: Pick<IDataService, "getAccountUsers" | "updateAccountProfile">,
  playerId: string | undefined,
  playerName: string,
  profilePhotoDataUrl: string | undefined,
) {
  if (profilePhotoDataUrl === undefined) {
    return;
  }

  try {
    const accounts = await dataService.getAccountUsers();
    const account = indexPlayerAccounts(accounts)(playerId, playerName);
    if (!account) return;
    await dataService.updateAccountProfile({
      birthDate: account.birthDate,
      email: account.email || undefined,
      name: playerName,
      phone: account.phone || undefined,
      playerId: account.playerId,
      profilePhotoDataUrl,
      role: account.role,
      userId: account.userId,
      username: account.username,
    });
  } catch (error) {
    logServerError("player.photo_sync_failed", error);
  }
}
