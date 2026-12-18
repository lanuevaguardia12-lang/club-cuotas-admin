import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { type FeePlayerCalculation } from "@/types/fee-calculator";
import { EmptyTableState, TableHead } from "@/components/fee-calculator/table-parts";
import { MatchDetails } from "@/components/fee-calculator/match-details";
import { Info, AmountWithHelp } from "@/components/fee-calculator/amount-with-help";
import {
  getBaseQuotaHelp,
  getRefundHelp,
  getQuotaWithAdjustmentsAndRefundsHelp,
  getExpenseCreditHelp,
  getFinalQuotaHelp,
} from "@/lib/fee-calculator/calculation-help";
import {
  formatCurrency,
  formatPreciseCurrency,
  formatSignedCurrency,
  formatPercent,
} from "@/lib/fee-calculator/format";

export function PlayerCalculationsTable({ rows }: { rows: FeePlayerCalculation[] }) {
  return (
    <section className="grid gap-3">
      <div>
        <h2 className="text-lg font-semibold">Cuota por jugador</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Cuota base con ajustes reales, más adicionales variables, menos devolución,
          gastos a favor y beneficios de recaudación.
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyTableState
          title="Sin cuotas por jugador"
          description="La cuota final aparece cuando existen jugadores activos y costos cargados para el período seleccionado."
        />
      ) : (
        <div className="border-border bg-card hidden overflow-hidden rounded-lg border md:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1140px] text-sm">
              <thead className="bg-muted/60">
                <tr className="border-border border-b">
                  <TableHead>Jugador</TableHead>
                  <TableHead>Base con ajustes</TableHead>
                  <TableHead>Partidos</TableHead>
                  <TableHead>Devolución</TableHead>
                  <TableHead>Subtotal con adicionales</TableHead>
                  <TableHead>Adicionales variables</TableHead>
                  <TableHead>Gastos</TableHead>
                  <TableHead>Beneficio recaudación</TableHead>
                  <TableHead>Cuota final</TableHead>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.playerId}
                    className="border-border border-b last:border-b-0"
                  >
                    <td className="px-4 py-3 font-medium">{row.playerName}</td>
                    <td className="px-4 py-3">
                      <AmountWithHelp
                        value={formatCurrency(row.baseQuota)}
                        help={getBaseQuotaHelp(row)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <MatchDetails row={row} />
                    </td>
                    <td className="px-4 py-3">
                      <AmountWithHelp
                        value={formatCurrency(row.refundAmount)}
                        help={getRefundHelp(row)}
                      />
                      <p className="text-muted-foreground text-xs">
                        {formatPercent(row.refundPercent / 100)}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      <AmountWithHelp
                        value={formatCurrency(row.quotaWithAdjustmentsAndRefunds)}
                        help={getQuotaWithAdjustmentsAndRefundsHelp(row)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <AmountWithHelp
                        value={formatSignedCurrency(row.additionalQuota ?? 0)}
                        help="Adicionales variables y sus ajustes. No integran la base de devoluciones."
                      />
                    </td>
                    <td className="px-4 py-3">
                      {row.expenseCredit > 0 ? (
                        <Badge variant="success">
                          <AmountWithHelp
                            value={`-${formatCurrency(row.expenseCredit)}`}
                            help={getExpenseCreditHelp(row)}
                          />
                        </Badge>
                      ) : (
                        <AmountWithHelp
                          value="-"
                          help={getExpenseCreditHelp(row)}
                          className="text-muted-foreground"
                        />
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {(row.benefitDiscount ?? 0) > 0 ? (
                        <Badge variant="success">
                          −{formatPreciseCurrency(row.benefitDiscount ?? 0)}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-base font-semibold">
                      <AmountWithHelp
                        value={formatCurrency(row.finalQuota)}
                        help={getFinalQuotaHelp(row)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {rows.length > 0 ? (
        <div className="grid gap-3 md:hidden">
          {rows.map((row) => (
            <Card key={row.playerId}>
              <CardContent className="grid gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">{row.playerName}</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {row.playedMatches}/{row.totalMatches} partidos
                    </p>
                  </div>
                </div>
                <div className="border-primary/20 bg-primary/5 rounded-md border p-3">
                  <p className="text-muted-foreground text-xs">Cuota final</p>
                  <p className="mt-1 text-2xl font-semibold">
                    <AmountWithHelp
                      value={formatCurrency(row.finalQuota)}
                      help={getFinalQuotaHelp(row)}
                    />
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Info
                    label="Base con ajustes"
                    value={formatCurrency(row.baseQuota)}
                    help={getBaseQuotaHelp(row)}
                  />
                  <Info
                    label="Devolución"
                    value={formatCurrency(row.refundAmount)}
                    help={getRefundHelp(row)}
                  />
                  <Info
                    label="Cuota con ajustes y devoluciones"
                    value={formatCurrency(row.quotaWithAdjustmentsAndRefunds)}
                    help={getQuotaWithAdjustmentsAndRefundsHelp(row)}
                  />
                  <Info
                    label="Adicionales variables"
                    value={formatSignedCurrency(row.additionalQuota ?? 0)}
                    help="No integran la base de devoluciones."
                  />
                  <Info
                    label="Gastos"
                    value={
                      row.expenseCredit > 0
                        ? `-${formatCurrency(row.expenseCredit)}`
                        : "-"
                    }
                    help={getExpenseCreditHelp(row)}
                  />
                  <Info
                    label="Beneficio recaudación"
                    value={
                      (row.benefitDiscount ?? 0) > 0
                        ? `−${formatPreciseCurrency(row.benefitDiscount ?? 0)}`
                        : "-"
                    }
                    help="Descuento aplicado desde el saldo de recaudaciones. No modifica la cuota base."
                  />
                  <Info label="Asistencia" value={formatPercent(row.attendanceRate)} />
                </div>
                <MatchDetails row={row} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </section>
  );
}
