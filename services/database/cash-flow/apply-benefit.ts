import "server-only";
import type { ApplyFundraisingBenefitInput } from "@/types/fundraising";
import type { FeeReaders } from "@/services/database/fee-calculator/read-inputs";
import { calculateFeePeriods } from "@/services/database/fee-calculator/calculate-periods";
import { assertValidPeriod } from "@/services/database/records/shared/periods";
import { ALL_FUNDRAISING_SOURCES, planFundraisingBenefit } from "@/lib/fundraising";
import { isCostActiveForPeriod } from "@/services/database/fee-calculator/cost-share";
import { appendFundraisingEvents } from "@/services/database/cash-flow/append-benefits";
import { createId } from "@/services/database/records/shared/id";

/** Valida el saldo y las cuotas con el mismo libro de recaudaciones de la transacción. */
export async function applyFundraisingBenefit(
  input: ApplyFundraisingBenefitInput,
  readers: FeeReaders,
): Promise<void> {
  assertValidPeriod(input.period);
  if (!Number.isFinite(input.percent) || input.percent <= 0 || input.percent > 100) {
    throw new Error("El porcentaje debe ser mayor a 0 y hasta 100.");
  }
  const ledger = await readers.ledger();
  if (
    input.playerIds &&
    (!input.playerIds.length || new Set(input.playerIds).size !== input.playerIds.length)
  ) {
    throw new Error("Seleccioná al menos un jugador, sin repetirlo.");
  }
  if (
    input.fundraisingId !== ALL_FUNDRAISING_SOURCES &&
    !ledger.sources.some(
      (item) => item.id === input.fundraisingId && item.period <= input.period,
    )
  ) {
    throw new Error("Elegí una recaudación disponible para este mes.");
  }
  const [calculator] = await calculateFeePeriods(
    readers,
    [input.period],
    new Date().toISOString(),
    ledger,
  );
  if (calculator.summary.quotaStatus !== "defined")
    throw new Error("Definí la cuota del mes antes de aplicar el beneficio.");
  if (
    input.costId &&
    !calculator.costs.some(
      (cost) =>
        cost.id === input.costId &&
        cost.type === "custom" &&
        isCostActiveForPeriod(cost, input.period),
    )
  ) {
    throw new Error("Elegí un gasto adicional variable de este mes.");
  }
  const { applications } = planFundraisingBenefit(calculator, input);
  if (!applications.length)
    throw new Error(
      "La selección ya tiene el beneficio aplicado o no tiene saldo ni importe del gasto a descontar.",
    );
  await appendFundraisingEvents(
    applications.map((application) => ({
      ...application,
      id: createId("benefit"),
      createdAt: new Date().toISOString(),
    })),
  );
}
