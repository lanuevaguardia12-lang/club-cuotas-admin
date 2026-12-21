import "server-only";
import { rowsToRecords, pick } from "@/services/database/record-fields";
import { monthNameToNumber } from "@/services/database/records/shared/periods";
import {
  parseClubDateTime,
  getTodayIsoDate,
} from "@/services/database/records/shared/dates";
import { normalizeClubPlayerName } from "@/services/database/players/identity";
import type { PlayerRecord } from "@/types/players";
import type { FeeRecord } from "@/services/database/records/fees/types";
import { mapRowsToPlayers } from "@/services/database/players/parse-player-rows";

function mapClubPaymentsByPlayerPeriod(rows: unknown[][]) {
  const payments = new Map<string, string>();

  for (const record of rowsToRecords(rows)) {
    const name = pick(record, [
      "nombren_del_jugador",
      "nombre_del_jugador",
      "nombre_jugador",
      "nombre_y_apellido",
      "jugador",
      "nombre",
      "player",
    ]);
    const year = Number(pick(record, ["ano", "anio", "year", "ano_vigente"]));
    const month = monthNameToNumber(
      pick(record, [
        "mes",
        "mes_vigente",
        "mes_de_la_cuota",
        "mes_cuota",
        "mes_pago",
        "month",
      ]),
    );
    const paidAt =
      parseClubDateTime(pick(record, ["marca_temporal", "timestamp", "fecha"])) ??
      getTodayIsoDate();

    if (!name || !Number.isFinite(year) || !month) {
      continue;
    }

    const period = `${year}-${String(month).padStart(2, "0")}`;
    payments.set(`${normalizeClubPlayerName(name)}:${period}`, paidAt);
  }

  return payments;
}

function mapFormResponsesToPaidFees(
  players: PlayerRecord[],
  rows: unknown[][],
): FeeRecord[] {
  const paymentsByPlayerPeriod = mapClubPaymentsByPlayerPeriod(rows);
  const playersByName = new Map(
    players.map((player) => [normalizeClubPlayerName(player.name), player]),
  );

  return Array.from(paymentsByPlayerPeriod.entries()).flatMap(([key, paidAt]) => {
    const [normalizedName, period] = key.split(":");
    const player = playersByName.get(normalizedName);

    if (!player || !period) {
      return [];
    }

    return {
      id: `form-payment-${player.id}-${period}`,
      playerId: player.id,
      period,
      amount: 0,
      status: "paid",
      dueDate: `${period}-10`,
      paidAt,
    } satisfies FeeRecord;
  });
}

/** El pago importado marca el período como pagado sin borrar el importe original. */
function mergeFeeRecords(primaryFees: FeeRecord[], paymentFees: FeeRecord[]) {
  const feesByKey = new Map<string, FeeRecord>();

  primaryFees.forEach((fee) => {
    feesByKey.set(`${fee.playerId}:${fee.period}`, fee);
  });

  paymentFees.forEach((paymentFee) => {
    const key = `${paymentFee.playerId}:${paymentFee.period}`;
    const existing = feesByKey.get(key);

    feesByKey.set(key, {
      ...existing,
      ...paymentFee,
      amount: Math.max(existing?.amount ?? 0, paymentFee.amount),
      status: "paid",
      paidAt: paymentFee.paidAt || existing?.paidAt,
    });
  });

  return Array.from(feesByKey.values());
}

export const financeImport = {
  mapFormResponsesToPaidFees,
  mergeFeeRecords,
  mapRowsToPlayers,
};
