import "server-only";
import type { AccountProfileRecord } from "@/services/database/records/accounts/profile";
import {
  rowsToRecords,
  pick,
  pickNumber,
  normalizeHeader,
} from "@/services/database/record-fields";
import { parseDate, parseDateTime } from "@/services/database/record-dates";
import { sanitizeProfilePhotoDataUrl } from "@/lib/profile-photo";
import type { AuthUser } from "@/types/auth";

export const accountProfileHeaders = [
  "player_id",
  "user_id",
  "username",
  "rol",
  "nombre",
  "fecha_nacimiento",
  "email",
  "telefono",
  "foto_perfil",
  "password_hash",
  "password_actualizado_en",
  "actualizado_en",
];

export function mapRowsToAccountProfiles(rows: unknown[][]): AccountProfileRecord[] {
  return rowsToRecords(rows).flatMap((record): AccountProfileRecord[] => {
    const userId = pick(record, ["user_id", "usuario_id"]);
    const username = pick(record, ["username", "usuario"]);

    if (!userId || !username) {
      return [];
    }

    return [
      {
        userId,
        username,
        memberNumber: pickNumber(record, ["member_number"]),
        role: normalizeRoleValue(pick(record, ["rol", "role"])),
        playerId: pick(record, ["player_id", "jugador_id"]),
        name: pick(record, ["nombre", "name"]),
        birthDate:
          parseDate(pick(record, ["fecha_nacimiento", "birth_date", "nacimiento"])) ?? "",
        email: pick(record, ["email", "correo", "mail"]),
        phone: pick(record, ["telefono", "phone", "whatsapp", "celular"]),
        profilePhotoDataUrl: sanitizeProfilePhotoDataUrl(
          pick(record, ["foto_perfil", "profile_photo", "profile_photo_data_url"]),
        ),
        passwordHash: pick(record, ["password_hash", "hash_password"]),
        passwordUpdatedAt:
          parseDateTime(
            pick(record, ["password_actualizado_en", "password_updated_at"]),
          ) ?? "",
        updatedAt: parseDateTime(pick(record, ["actualizado_en", "updated_at"])) ?? "",
      },
    ];
  });
}

export function buildAccountProfileWritableRow(
  headers: string[],
  profile: AccountProfileRecord,
) {
  const values: Record<string, string> = {
    actualizado_en: profile.updatedAt,
    birth_date: profile.birthDate,
    email: profile.email,
    fecha_nacimiento: profile.birthDate,
    foto_perfil: profile.profilePhotoDataUrl,
    member_number: profile.memberNumber?.toString() ?? "",
    nombre: profile.name,
    password_actualizado_en: profile.passwordUpdatedAt,
    password_hash: profile.passwordHash,
    player_id: profile.playerId ?? "",
    phone: profile.phone,
    profile_photo: profile.profilePhotoDataUrl,
    profile_photo_data_url: profile.profilePhotoDataUrl,
    rol: profile.role,
    role: profile.role,
    telefono: profile.phone,
    updated_at: profile.updatedAt,
    user_id: profile.userId,
    username: profile.username,
    usuario: profile.username,
    usuario_id: profile.userId,
  };

  return headers.map((header) => values[normalizeHeader(header)] ?? "");
}

function normalizeRoleValue(value: string): AuthUser["role"] {
  return value === "admin" ||
    value === "treasurer" ||
    value === "coach" ||
    value === "player" ||
    value === "fan"
    ? value
    : "player";
}
