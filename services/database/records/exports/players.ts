import "server-only";
import type { PlayerRecord } from "@/types/players";
import type { ExportData, ExportColumn, ExportRow } from "@/types/export";
import { buildExportData } from "@/services/database/records/exports/build-export";
import { isDroppedPlayer } from "@/services/database/records/dashboard/player-activity";

export function buildPlayersExport(players: PlayerRecord[]): ExportData {
  const columns: ExportColumn[] = [
    { key: "id", header: "ID" },
    { key: "name", header: "Nombre" },
    { key: "category", header: "Categoria" },
    { key: "phone", header: "Telefono" },
    { key: "monthlyFee", header: "Valor de cuota", type: "currency" },
    { key: "status", header: "Estado" },
    { key: "joinedAt", header: "Fecha alta", type: "date" },
    { key: "leftAt", header: "Fecha baja", type: "date" },
    { key: "observations", header: "Observaciones" },
  ];
  const rows = players.map<ExportRow>((player) => ({
    id: player.id,
    name: player.name,
    category: player.category,
    phone: player.phone,
    monthlyFee: player.monthlyFee,
    status: formatPlayerStatus(player),
    joinedAt: player.joinedAt ?? "",
    leftAt: player.leftAt ?? "",
    observations: player.observations,
  }));

  return buildExportData("players", "Jugadores", "jugadores", columns, rows);
}

function formatPlayerStatus(player: PlayerRecord) {
  if (isDroppedPlayer(player)) {
    return "Inactivo";
  }

  return player.status || "Activo";
}
