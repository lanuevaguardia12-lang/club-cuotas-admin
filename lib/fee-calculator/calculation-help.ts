import { type FeePlayerCalculation } from "@/types/fee-calculator";
import {
  formatCurrency,
  formatPreciseCurrency,
  formatSignedCurrency,
  formatPercent,
  formatPeriod,
} from "@/lib/fee-calculator/format";

export function getBaseQuotaHelp(row: FeePlayerCalculation) {
  return [
    "Base con ajustes.",
    `Toma los costos de base asignados a ${row.playerName}, dividiendo cada costo por el campo Dividir por personas. Excluye adicionales variables y beneficios.`,
    `${formatCurrency(row.plannedCurrentQuota)} de cuota base del mes ${formatSignedCurrency(
      row.previousCostVariance,
    )} de ajustes reales del mes anterior = ${formatCurrency(row.baseQuota)}.`,
  ].join(" ");
}

export function getRefundHelp(row: FeePlayerCalculation) {
  return [
    "Devolución por asistencia.",
    `Toma ${formatPercent(row.refundPercent / 100)} sobre ${formatCurrency(
      row.previousBaseQuota,
    )}, que es la cuota base del mes anterior de ${row.playerName}, sin adicionales ni beneficios.`,
    `Resultado: ${formatCurrency(row.refundAmount)}.`,
  ].join(" ");
}

export function getQuotaWithAdjustmentsAndRefundsHelp(row: FeePlayerCalculation) {
  return `Base con ajustes ${formatCurrency(row.baseQuota)} menos devolución ${formatCurrency(
    row.refundAmount,
  )} más adicionales variables ${formatCurrency(row.additionalQuota ?? 0)} = ${formatCurrency(row.quotaWithAdjustmentsAndRefunds)}. La devolución del mes siguiente usa la cuota base, antes de estos descuentos.`;
}

export function getExpenseCreditHelp(row: FeePlayerCalculation) {
  if (row.expenseCredit <= 0) {
    return `No hay gastos a favor cargados para ${row.playerName} en ${formatPeriod(
      row.previousPeriod,
    )}.`;
  }

  return `Gastos a favor de ${row.playerName} en ${formatPeriod(
    row.previousPeriod,
  )}: ${formatCurrency(row.expenseCredit)}. Se restan después de la cuota con ajustes y devoluciones.`;
}

export function getFinalQuotaHelp(row: FeePlayerCalculation) {
  return `Cuota final = cuota con ajustes y devoluciones ${formatCurrency(
    row.quotaWithAdjustmentsAndRefunds,
  )} (incluye los adicionales variables) menos gastos a favor ${formatCurrency(row.expenseCredit)} menos beneficio de recaudación ${formatPreciseCurrency(row.benefitDiscount ?? 0)} = ${formatCurrency(
    row.finalQuota,
  )}.`;
}
