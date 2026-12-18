import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type CashFlowScenario, type CashFlowTransaction } from "@/types/dashboard";
import { formatCurrency, formatPeriod } from "@/lib/fee-calculator/format";
import { typeLabels } from "@/lib/cash-flow/labels";

export function CashFlowTransactionsList({
  canWrite,
  deletingId,
  onDelete,
  onEdit,
  playerPaidExpenses,
  scenario,
  transactions,
}: {
  canWrite: boolean;
  deletingId: string;
  onDelete: (transaction: CashFlowTransaction) => void;
  onEdit: (transaction: CashFlowTransaction) => void;
  playerPaidExpenses: CashFlowTransaction[];
  scenario: CashFlowScenario;
  transactions: CashFlowTransaction[];
}) {
  const isDraft = scenario === "draft";

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isDraft ? "Movimientos hipotéticos" : "Movimientos adicionales"}
        </CardTitle>
        <p className="text-muted-foreground text-sm">
          {isDraft
            ? "Ingresos y gastos del borrador. No modifican el Cash Flow real."
            : "Ingresos y gastos manuales. Las cuotas esperadas no se editan acá."}
        </p>
      </CardHeader>
      <CardContent className="grid gap-4">
        {transactions.length === 0 ? (
          <div className="border-border rounded-lg border border-dashed p-4">
            <h3 className="font-semibold">
              {isDraft ? "Sin movimientos hipotéticos" : "Sin movimientos adicionales"}
            </h3>
            <p className="text-muted-foreground mt-2 text-sm">
              {isDraft
                ? "Cargá gastos o ingresos hipotéticos para proyectar el mes."
                : "Cargá gastos o ingresos extra para completar el cash flow."}
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {transactions.map((transaction) => (
              <div
                key={transaction.id}
                className="border-border bg-background grid gap-3 rounded-lg border p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-medium">{transaction.concept}</h3>
                      <Badge
                        variant={transaction.type === "income" ? "success" : "danger"}
                      >
                        {transaction.incomeKind === "fundraising"
                          ? "Recaudación"
                          : typeLabels[transaction.type]}
                      </Badge>
                      {transaction.repeatsMonthly ? (
                        <Badge variant="secondary">Recurrente</Badge>
                      ) : null}
                    </div>
                    <p className="text-muted-foreground mt-1 text-xs">
                      {transaction.repeatsMonthly
                        ? `${formatPeriod(transaction.startPeriod)} a ${formatPeriod(transaction.endPeriod)}`
                        : formatPeriod(transaction.period)}
                    </p>
                  </div>
                  <p className="shrink-0 font-semibold">
                    {formatCurrency(transaction.amount)}
                  </p>
                </div>
                {transaction.notes ? (
                  <p className="text-muted-foreground text-sm">{transaction.notes}</p>
                ) : null}
                {transaction.incomeKind === "fundraising" ? (
                  <p className="text-muted-foreground text-sm">
                    Saldo distribuido entre{" "}
                    {transaction.participantPlayerIds?.length ?? 0} jugadores. Para editar
                    o eliminar la recaudación, quitá primero los beneficios que sigan
                    aplicados en el calculador de cuotas.
                  </p>
                ) : null}
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!canWrite}
                    onClick={() => onEdit(transaction)}
                  >
                    <Pencil />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!canWrite || deletingId === transaction.id}
                    onClick={() => onDelete(transaction)}
                  >
                    <Trash2 />
                    Eliminar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
        {playerPaidExpenses.length ? (
          <div className="bg-muted/40 text-muted-foreground grid gap-2 rounded-lg border p-4">
            <div>
              <h3 className="text-sm font-medium">Gastos cubiertos por jugadores</h3>
              <p className="mt-1 text-xs">
                Solo informativo: no suma ni resta en los gastos de Cash Flow. El importe
                ya se descuenta de la cuota del jugador.
              </p>
            </div>
            {playerPaidExpenses.map((expense) => (
              <div
                key={expense.id}
                className="flex flex-wrap items-start justify-between gap-2 border-t pt-2 text-sm"
              >
                <p>
                  {formatCurrency(expense.amount)} pertenece al gasto “{expense.concept}”.
                  {expense.notes ? ` ${expense.notes}` : ""}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
