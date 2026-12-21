import "server-only";
import type { PlayerRecord } from "@/types/players";
import type { FeeRecord } from "@/services/database/records/fees/types";
import type { ExportData, ExportColumn, ExportRow } from "@/types/export";
import { compareFeesDesc } from "@/services/database/records/fees/by-player";
import { buildExportData } from "@/services/database/records/exports/build-export";

export function buildIncomeExport(
  players: PlayerRecord[],
  fees: FeeRecord[],
): ExportData {
  const playersById = new Map(players.map((player) => [player.id, player]));
  const columns: ExportColumn[] = [
    { key: "period", header: "Periodo" },
    { key: "paidAt", header: "Fecha de pago", type: "date" },
    { key: "playerId", header: "ID jugador" },
    { key: "playerName", header: "Jugador" },
    { key: "category", header: "Categoria" },
    { key: "amount", header: "Ingreso", type: "currency" },
    { key: "source", header: "Origen" },
  ];
  const rows = fees
    .filter((fee) => fee.status === "paid")
    .sort(compareFeesDesc)
    .map<ExportRow>((fee) => {
      const player = playersById.get(fee.playerId);

      return {
        period: fee.period,
        paidAt: fee.paidAt ?? "",
        playerId: fee.playerId,
        playerName: player?.name ?? fee.playerId,
        category: player?.category ?? "",
        amount: fee.amount,
        source: "Cuota",
      };
    });

  return buildExportData("income", "Ingresos", "ingresos", columns, rows);
}
