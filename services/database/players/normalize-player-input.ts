import { sanitizeProfilePhotoDataUrl } from "@/lib/profile-photo";
import { parseDate } from "@/services/database/record-dates";
import {
  createClubPlayerId,
  createUniqueClubPlayerId,
} from "@/services/database/players/identity";
import type { PlayerDirectoryItem, UpsertPlayerInput } from "@/types/players";

/** Merge partial edits without losing the original ID, join date or photo. */
export function normalizePlayerInput(
  input: UpsertPlayerInput,
  existingIds: Set<string>,
  now: string,
  targetId?: string,
  existing?: PlayerDirectoryItem,
): PlayerDirectoryItem {
  const name = input.name.trim();
  const id =
    targetId ||
    input.id?.trim() ||
    createUniqueClubPlayerId(createClubPlayerId(name) || "player", existingIds);
  const status = input.status ?? existing?.status ?? "active";

  return {
    id,
    name,
    phone: input.phone?.trim() ?? existing?.phone ?? "",
    email: input.email?.trim() ?? existing?.email ?? "",
    category: input.category?.trim() || existing?.category || "Plantel",
    dni: input.dni?.trim() ?? existing?.dni ?? "",
    preferredFoot: input.preferredFoot ?? existing?.preferredFoot ?? "",
    jerseyNumber: input.jerseyNumber?.trim() ?? existing?.jerseyNumber ?? "",
    profilePhotoDataUrl:
      input.profilePhotoDataUrl === undefined
        ? (existing?.profilePhotoDataUrl ?? "")
        : sanitizeProfilePhotoDataUrl(input.profilePhotoDataUrl),
    birthDate: input.birthDate
      ? (parseDate(input.birthDate) ?? existing?.birthDate ?? "")
      : (existing?.birthDate ?? ""),
    position: input.position?.trim() ?? existing?.position ?? "",
    secondPosition: input.secondPosition?.trim() ?? existing?.secondPosition ?? "",
    notes: input.notes?.trim() ?? existing?.notes ?? "",
    status,
    joinedAt: existing?.joinedAt || now.slice(0, 10),
    leftAt: status === "inactive" ? existing?.leftAt || now.slice(0, 10) : "",
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}
