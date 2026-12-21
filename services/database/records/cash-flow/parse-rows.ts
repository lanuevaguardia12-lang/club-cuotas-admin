import "server-only";
import type {
  CashFlowTransactionRecord,
  CashFlowTransactionType,
  CashFlowScenario,
} from "@/types/dashboard";
import { rowsToRecords, pick, normalizeText } from "@/services/database/record-fields";
import { parseDate, parseDateTime } from "@/services/database/record-dates";
import { parseMoney } from "@/services/database/record-money";
import { normalizePeriod } from "@/services/database/records/shared/periods";
import { getPeriodFromDate } from "@/services/database/records/shared/dates";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import { parseLooseBoolean } from "@/services/database/records/shared/boolean";
import { parseFundraisingAllocations } from "@/lib/fundraising";

export function mapRowsToCashFlowTransactions(
  rows: unknown[][],
  includeInactive = false,
): CashFlowTransactionRecord[] {
  return rowsToRecords(rows)
    .map((record, index): CashFlowTransactionRecord | null => {
      const date = parseDate(pick(record, ["fecha", "date", "dia", "day"]));
      const rawAmount = parseMoney(
        pick(record, ["monto", "importe", "amount", "valor", "total"]),
      );
      const type = normalizeCashFlowType(
        pick(record, ["tipo", "type", "movimiento", "clase"]),
        rawAmount,
      );
      const amount = Math.abs(rawAmount);
      const period =
        normalizePeriod(pick(record, ["periodo", "period", "mes"])) ??
        getPeriodFromDate(date) ??
        getCurrentPeriod();
      const startPeriod =
        normalizePeriod(
          pick(record, ["vigencia_desde", "desde", "start_period", "periodo_desde"]),
        ) ?? period;
      const rawEndPeriod =
        normalizePeriod(
          pick(record, ["vigencia_hasta", "hasta", "end_period", "periodo_hasta"]),
        ) ?? startPeriod;
      const endPeriod = rawEndPeriod < startPeriod ? startPeriod : rawEndPeriod;
      const repeatsMonthly = parseLooseBoolean(
        pick(record, ["repite_mensual", "repite", "mensual", "recurrente"]),
        false,
      );
      const active = parseLooseBoolean(pick(record, ["activo", "active"]), true);
      const scenario = normalizeCashFlowScenario(
        pick(record, ["escenario", "scenario", "tipo_escenario"]),
      );

      if (!includeInactive && (amount === 0 || !active)) {
        return null;
      }

      const fundraisingAllocations = parseFundraisingAllocations(
        pick(record, ["reparto_recaudacion"]),
      );
      return {
        id:
          pick(record, ["id", "movimiento_id", "transaction_id", "cash_flow_id"]) ||
          `cash-flow-${index + 1}`,
        date,
        period,
        type,
        concept:
          pick(record, [
            "concepto",
            "descripcion",
            "description",
            "detalle",
            "categoria",
            "category",
          ]) || "-",
        amount,
        repeatsMonthly,
        startPeriod,
        endPeriod: repeatsMonthly ? endPeriod : period,
        notes: pick(record, ["notas", "notes", "observaciones"]),
        active,
        source: "manual",
        scenario,
        incomeKind:
          pick(record, ["tipo_ingreso"]) === "fundraising" ? "fundraising" : "general",

        participantPlayerIds: fundraisingAllocations.map((item) => item.playerId),
        fundraisingAllocations,
        createdAt:
          parseDateTime(pick(record, ["creado_en", "created_at", "created"])) ??
          new Date().toISOString(),
        updatedAt:
          parseDateTime(
            pick(record, ["actualizado_en", "updated_at", "updated", "modificado"]),
          ) ?? new Date().toISOString(),
      };
    })
    .filter((transaction): transaction is CashFlowTransactionRecord =>
      Boolean(transaction),
    );
}

function normalizeCashFlowType(value: string, amount: number): CashFlowTransactionType {
  const type = normalizeText(value);

  if (
    [
      "gasto",
      "gastos",
      "expense",
      "expenses",
      "egreso",
      "egresos",
      "salida",
      "pago",
      "compra",
    ].includes(type)
  ) {
    return "expense";
  }

  if (
    ["ingreso", "ingresos", "income", "entrada", "cobro", "cobranza", "venta"].includes(
      type,
    )
  ) {
    return "income";
  }

  return amount < 0 ? "expense" : "income";
}

function normalizeCashFlowScenario(value: string): CashFlowScenario {
  const scenario = normalizeText(value);

  if (
    [
      "draft",
      "borrador",
      "hipotetico",
      "hipotetica",
      "proyeccion",
      "simulacion",
    ].includes(scenario)
  ) {
    return "draft";
  }

  return "real";
}
