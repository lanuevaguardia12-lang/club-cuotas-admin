import "server-only";
import type {
  AccountProfile,
  PlayerAttendanceSummary,
  UpdateAccountProfileInput,
} from "@/types/account";
import type { AuthUser } from "@/types/auth";
import type { PlayerRecord, PlayerSportsProfile } from "@/types/players";
import { sanitizeProfilePhotoDataUrl } from "@/lib/profile-photo";
import { createEmptyPlayerAttendanceSummary } from "@/services/database/player-of-match/attendance-summary";

export interface AccountProfileRecord extends AccountProfile {
  passwordHash: string;
}

export function buildAccountProfile(
  user: AuthUser,
  account?: AccountProfileRecord,
  player?: PlayerRecord | null,
  attendance?: PlayerAttendanceSummary,
  sports?: PlayerSportsProfile,
): AccountProfile {
  return {
    userId: user.id,
    username: user.username,
    role: user.role,
    memberNumber: account?.memberNumber,
    name: account?.name || player?.name || user.name,
    birthDate: account?.birthDate || player?.birthDate || "",
    email: account?.email ?? "",
    phone: account?.phone || player?.phone || "",
    profilePhotoDataUrl:
      sanitizeProfilePhotoDataUrl(account?.profilePhotoDataUrl) ||
      player?.profilePhotoDataUrl ||
      "",
    player: player
      ? {
          id: player.id,
          name: player.name,
          birthDate: player.birthDate,
          category: player.category,
          dni: player.dni,
          preferredFoot: player.preferredFoot,
          jerseyNumber: player.jerseyNumber,
          position: player.position,
          secondPosition: player.secondPosition,
          status: player.status,
          mvpWins: sports?.mvps,
          goals: sports?.goals,
          attendance: attendance ?? createEmptyPlayerAttendanceSummary(),
        }
      : undefined,
    updatedAt: account?.updatedAt ?? "",
    passwordUpdatedAt: account?.passwordUpdatedAt ?? "",
  };
}

export function buildAccountProfileFromInput(
  input: UpdateAccountProfileInput,
  existing?: AccountProfileRecord,
): AccountProfileRecord {
  return {
    userId: input.userId,
    username: input.username,
    role: input.role,
    playerId: input.playerId ?? existing?.playerId,
    name: input.name.trim(),
    birthDate: input.birthDate?.trim() ?? existing?.birthDate ?? "",
    email: input.email?.trim() ?? "",
    phone: input.phone?.trim() ?? "",
    profilePhotoDataUrl: sanitizeProfilePhotoDataUrl(input.profilePhotoDataUrl),
    passwordHash: existing?.passwordHash ?? "",
    passwordUpdatedAt: existing?.passwordUpdatedAt ?? "",
    updatedAt: new Date().toISOString(),
  };
}
