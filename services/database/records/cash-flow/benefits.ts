import "server-only";
import type { FundraisingBenefitApplication } from "@/types/fundraising";
import { rowsToRecords, pick } from "@/services/database/record-fields";
import { parseFundraisingAllocations } from "@/lib/fundraising";

export function mapRowsToFundraisingBenefits(
  rows: unknown[][],
): FundraisingBenefitApplication[] {
  return rowsToRecords(rows).map((record) => ({
    id: pick(record, ["id"]),
    reversalOf: pick(record, ["anula_beneficio_id"]) || undefined,
    fundraisingId: pick(record, ["recaudacion_id"]),
    concept: pick(record, ["concepto"]),
    period: pick(record, ["periodo"]),
    percent: Number(pick(record, ["porcentaje"])),
    createdAt: pick(record, ["creado_en"]),
    allocations: parseFundraisingAllocations(pick(record, ["reparto"])),
    costId: pick(record, ["costo_id"]) || undefined,
    costName: pick(record, ["costo_nombre"]) || undefined,
    costAmounts: JSON.parse(pick(record, ["limites_gasto"]) || "{}") as Record<
      string,
      number
    >,
  }));
}
