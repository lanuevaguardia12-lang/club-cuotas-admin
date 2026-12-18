import { parsePreferredFoot } from "@/lib/preferred-foot";
import { sanitizeProfilePhotoDataUrl } from "@/lib/profile-photo";
import { parseDate, parseDateTime } from "@/services/database/record-dates";
import { parseMoney } from "@/services/database/record-money";
import {
  type SheetRecord,
  normalizeText,
  rowsToRecords,
  pick,
} from "@/services/database/record-fields";
import {
  createClubPlayerId,
  normalizeClubPhone,
} from "@/services/database/players/identity";
import { playerColumns as fields } from "@/services/database/players/player-rows";
import { normalizePlayerDirectoryStatus } from "@/services/database/players/player-status";
import type { PlayerDirectoryItem, PlayerRecord } from "@/types/players";

function readName(record: SheetRecord) {
  return pick(record, ["nombre_y_apellido", "nombre_apellido", ...fields.name]);
}

function readPlayerDetails(record: SheetRecord) {
  return {
    dni: pick(record, fields.dni),
    preferredFoot: parsePreferredFoot(pick(record, fields.preferredFoot)),
    jerseyNumber: pick(record, [...fields.jerseyNumber, "numero"]),
    profilePhotoDataUrl: sanitizeProfilePhotoDataUrl(
      pick(record, fields.profilePhotoDataUrl),
    ),
    birthDate: parseDate(pick(record, fields.birthDate)) ?? "",
    position: pick(record, fields.position),
    secondPosition: pick(record, fields.secondPosition),
    email: pick(record, fields.email),
  };
}

/** Financial records preserve row order and membership IDs even for unnamed players. */
export function mapRowsToPlayers(rows: unknown[][]): PlayerRecord[] {
  return rowsToRecords(rows).map((record, index) => {
    const name = readName(record);
    return {
      id:
        pick(record, [...fields.id, "socio_id", "id_socio"]) ||
        name ||
        `player-${index + 1}`,
      name: name || `Jugador ${index + 1}`,
      category: pick(record, fields.category) || "Sin categoria",
      ...readPlayerDetails(record),
      phone: normalizeClubPhone(pick(record, fields.phone)) || "-",
      monthlyFee: parseMoney(
        pick(record, ["cuota", "monto_mensual", "monthly_fee", "importe"]),
      ),
      observations: pick(record, fields.notes) || "-",
      status: normalizeText(pick(record, fields.status)),
      joinedAt: parseDate(
        pick(record, [
          "fecha_alta",
          "alta",
          "fecha_ingreso",
          "ingreso",
          "joined_at",
          "created_at",
          "fecha_registro",
        ]),
      ),
      leftAt: parseDate(
        pick(record, [
          "fecha_baja",
          "baja",
          "fecha_egreso",
          "egreso",
          "left_at",
          "deleted_at",
        ]),
      ),
    };
  });
}

/** The editable directory keeps contact formatting and excludes unnamed records. */
export function mapRowsToPlayerDirectoryItems(rows: unknown[][]): PlayerDirectoryItem[] {
  return rowsToRecords(rows)
    .map((record, index) => {
      const name = readName(record);

      if (!name) {
        return null;
      }

      const id =
        pick(record, fields.id) || createClubPlayerId(name) || `player-${index + 1}`;
      const leftAt = parseDate(
        pick(record, ["fecha_baja", "baja", "left_at", "deleted_at"]),
      );
      const status = normalizePlayerDirectoryStatus(pick(record, fields.status), leftAt);
      const createdAt =
        parseDateTime(pick(record, ["creado_en", "created_at", "created"])) ?? "";
      const updatedAt =
        parseDateTime(
          pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
        ) || createdAt;
      return {
        id,
        name,
        ...readPlayerDetails(record),
        phone: pick(record, fields.phone),
        category: pick(record, fields.category) || "Plantel",
        notes: pick(record, fields.notes),
        status,
        joinedAt:
          parseDate(
            pick(record, ["fecha_alta", "alta", "fecha_ingreso", "ingreso", "joined_at"]),
          ) || createdAt.slice(0, 10),
        leftAt: status === "inactive" ? leftAt || "" : "",
        createdAt,
        updatedAt,
      } satisfies PlayerDirectoryItem;
    })
    .filter((player) => player !== null)
    .sort((left, right) => left.name.localeCompare(right.name, "es"));
}
