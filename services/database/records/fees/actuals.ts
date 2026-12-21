import "server-only";
import type {
  FeeCalculatorActual,
  UpdateFeeCalculatorActualInput,
} from "@/types/fee-calculator";
import { rowsToRecords, pick } from "@/services/database/record-fields";
import { normalizePeriod } from "@/services/database/records/shared/periods";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import { parseMoney } from "@/services/database/record-money";
import { parseDateTime } from "@/services/database/record-dates";

export const feeCalculatorActualHeaders = [
  "id",
  "costo_id",
  "periodo",
  "cantidad_real",
  "monto_real",
  "notas",
  "actualizado_en",
];

export function mapRowsToFeeCalculatorActuals(rows: unknown[][]): FeeCalculatorActual[] {
  return rowsToRecords(rows)
    .map((record, index) => {
      const period =
        normalizePeriod(pick(record, ["periodo", "period", "mes"])) ?? getCurrentPeriod();
      const costId = pick(record, ["costo_id", "cost_id", "id_costo"]);
      const actualAmountValue = pick(record, [
        "monto_real",
        "importe_real",
        "actual_amount",
        "total_real",
        "monto_pagado",
      ]);

      if (!costId) {
        return null;
      }

      const actual: FeeCalculatorActual = {
        id: pick(record, ["id", "real_id", "actual_id"]) || `actual-${index + 1}`,
        costId,
        period,
        actualUnits: Math.max(
          parseMoney(
            pick(record, ["cantidad_real", "canchas_reales", "actual_units", "cantidad"]),
          ),
          0,
        ),
        notes: pick(record, ["notas", "notes", "observaciones"]),
        updatedAt:
          parseDateTime(
            pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
          ) ?? new Date().toISOString(),
      };

      if (actualAmountValue) {
        actual.actualAmount = Math.max(parseMoney(actualAmountValue), 0);
      }

      return actual;
    })
    .filter((actual): actual is FeeCalculatorActual => Boolean(actual));
}

export function normalizeFeeCalculatorActualInput(
  input: UpdateFeeCalculatorActualInput,
): Omit<FeeCalculatorActual, "id" | "updatedAt"> {
  return {
    costId: input.costId.trim(),
    period: input.period,
    actualUnits: Math.max(Number(input.actualUnits), 0),
    actualAmount:
      typeof input.actualAmount === "number" && Number.isFinite(input.actualAmount)
        ? Math.max(input.actualAmount, 0)
        : undefined,
    notes: input.notes?.trim() ?? "",
  };
}

export function buildFeeCalculatorActualWritableRow(
  headers: string[],
  actual: FeeCalculatorActual,
) {
  const values: Record<string, string | number> = {
    id: actual.id,
    real_id: actual.id,
    actual_id: actual.id,
    costo_id: actual.costId,
    cost_id: actual.costId,
    id_costo: actual.costId,
    periodo: actual.period,
    period: actual.period,
    mes: actual.period,
    cantidad_real: actual.actualUnits,
    canchas_reales: actual.actualUnits,
    actual_units: actual.actualUnits,
    cantidad: actual.actualUnits,
    monto_real: actual.actualAmount ?? "",
    importe_real: actual.actualAmount ?? "",
    actual_amount: actual.actualAmount ?? "",
    total_real: actual.actualAmount ?? "",
    monto_pagado: actual.actualAmount ?? "",
    notas: actual.notes,
    notes: actual.notes,
    observaciones: actual.notes,
    actualizado_en: actual.updatedAt,
    updated_at: actual.updatedAt,
  };

  return headers.map((header) => values[header] ?? "");
}
