import { normalizeHeader } from "@/services/database/record-fields";
import type { PlayerDirectoryItem } from "@/types/players";

// The first alias is the canonical header. Keep the historical export order.
export const playerColumns = {
  id: ["id", "jugador_id", "id_jugador", "player_id"],
  name: ["nombre", "nombre_y_apellido", "nombre_apellido", "name", "jugador", "player"],
  phone: ["telefono", "phone", "whatsapp", "celular"],
  email: ["email", "correo", "mail", "correo_electronico"],
  category: ["categoria", "category", "division", "equipo"],
  dni: ["dni", "documento", "document_number", "numero_documento"],
  preferredFoot: ["pie_habil"],
  jerseyNumber: [
    "numero_camiseta",
    "camiseta",
    "dorsal",
    "jersey_number",
    "shirt_number",
  ],
  profilePhotoDataUrl: ["foto_perfil", "profile_photo", "profile_photo_data_url"],
  birthDate: [
    "fecha_nacimiento",
    "nacimiento",
    "birth_date",
    "date_of_birth",
    "cumpleanos",
  ],
  position: ["posicion", "position", "puesto"],
  secondPosition: [
    "segunda_posicion",
    "posicion_secundaria",
    "second_position",
    "secondary_position",
    "segundo_puesto",
  ],
  notes: ["observaciones", "observacion", "notas", "notes"],
  status: ["estado", "status"],
  joinedAt: ["fecha_alta", "alta", "joined_at"],
  leftAt: ["fecha_baja", "baja", "left_at"],
  createdAt: ["creado_en", "created_at"],
  updatedAt: ["actualizado_en", "updated_at"],
} satisfies Record<keyof PlayerDirectoryItem, string[]>;

type Column = keyof PlayerDirectoryItem;
const columns = Object.keys(playerColumns) as Column[];
export const playerDirectoryHeaders = columns.map((key) => playerColumns[key][0]);
const fieldByHeader = new Map<string, Column>();
for (const key of columns) {
  for (const alias of playerColumns[key]) fieldByHeader.set(alias, key);
}

function cell(player: PlayerDirectoryItem, key: Column) {
  return key === "status"
    ? player.status === "active"
      ? "activo"
      : "inactivo"
    : (player[key] ?? "");
}

/** Serialize arbitrary import/export headers, including the English status column. */
export function buildPlayerDirectoryWritableRow(
  headers: string[],
  player: PlayerDirectoryItem,
) {
  return headers.map((header) => {
    const alias = normalizeHeader(header);
    if (alias === "status") return player.status ?? "";
    const field = fieldByHeader.get(alias);
    return field ? cell(player, field) : "";
  });
}

/** The database always uses the same column order, so skip alias lookup per row. */
export function buildPlayerDirectoryRows(players: PlayerDirectoryItem[]) {
  return [
    playerDirectoryHeaders,
    ...players.map((player) => columns.map((key) => cell(player, key))),
  ];
}
