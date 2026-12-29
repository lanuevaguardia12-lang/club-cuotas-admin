import "server-only";
import type { ExportDataset, ExportData } from "@/types/export";
import { buildCashFlowExport } from "@/services/database/records/exports/cash-flow";
import { readCashFlowTransactions } from "@/services/database/cash-flow/read-ledger";
import { buildPlayersExport } from "@/services/database/records/exports/players";
import { mapRowsToPlayers } from "@/services/database/players/parse-player-rows";
import { readPlayerDirectoryRows } from "@/services/database/players/read-directory-rows";
import { FinanceStore } from "@/services/database/finance-store";
import type { FeeRecord } from "@/services/database/records/fees/types";
import { buildFeesExport } from "@/services/database/records/exports/fees";
import { buildIncomeExport } from "@/services/database/records/exports/income";

/** Consulta solo las fuentes del archivo solicitado. */
export async function getExportData(dataset: ExportDataset): Promise<ExportData> {
  if (dataset === "cash-flow") {
    return buildCashFlowExport(await readCashFlowTransactions());
  }

  if (dataset === "players")
    return buildPlayersExport(mapRowsToPlayers(await readPlayerDirectoryRows()));
  const [rows, fees] = await Promise.all([
    readPlayerDirectoryRows(),
    new FinanceStore().list<FeeRecord>("fees"),
  ]);
  const players = mapRowsToPlayers(rows);

  if (dataset === "fees") {
    return buildFeesExport(players, fees);
  }

  return buildIncomeExport(players, fees);
}
