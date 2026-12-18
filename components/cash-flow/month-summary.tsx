import { AlertTriangle, CircleDollarSign } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  type CashFlowMatrixRow,
  type CashFlowMonthlyPoint,
  type CashFlowTransactionType,
} from "@/types/dashboard";
import { formatPeriod } from "@/lib/fee-calculator/format";
import { ConceptBreakdown } from "@/components/cash-flow/concept-breakdown";
import { SummaryItem } from "@/components/cash-flow/summary-item";
import { getRowsForPeriod, getFinancialState } from "@/lib/cash-flow/month-summary";

export function CashFlowMonthSummary({
  canWrite,
  matrixRows,
  onInitialBalance,
  selectedMonth,
}: {
  canWrite: boolean;
  matrixRows: CashFlowMatrixRow[];
  onInitialBalance: (type: CashFlowTransactionType) => void;
  selectedMonth?: CashFlowMonthlyPoint;
}) {
  if (!selectedMonth) {
    return null;
  }

  const state = getFinancialState(selectedMonth);
  const incomeRows = getRowsForPeriod(matrixRows, selectedMonth.period, "income");
  const expenseRows = getRowsForPeriod(matrixRows, selectedMonth.period, "expense");

  return (
    <Card>
      <CardHeader className="gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>
              Resumen operativo de {formatPeriod(selectedMonth.period)}
            </CardTitle>
            <Badge variant={state.variant}>{state.label}</Badge>
          </div>
          <p className="text-muted-foreground mt-2 text-sm">{state.detail}</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            disabled={!canWrite}
            onClick={() => onInitialBalance("income")}
          >
            <CircleDollarSign />
            Saldo inicial
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!canWrite}
            onClick={() => onInitialBalance("expense")}
          >
            <AlertTriangle />
            Deuda inicial
          </Button>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <SummaryItem
            label="Saldo inicial"
            value={selectedMonth.openingCashBalance}
            mode="signed"
          />
          <SummaryItem label="Ingresos" value={selectedMonth.ingresos} />
          <SummaryItem label="Gastos" value={selectedMonth.gastos} mode="expense" />
          <SummaryItem
            label="Resultado mes"
            value={selectedMonth.balance}
            mode="signed"
          />
          <SummaryItem
            label="Saldo final"
            value={selectedMonth.cashBalance}
            mode="signed"
            strong
          />
        </section>
        <section className="grid gap-4 lg:grid-cols-2">
          <ConceptBreakdown title="Ingresos del mes" rows={incomeRows} />
          <ConceptBreakdown title="Gastos del mes" rows={expenseRows} isExpense />
        </section>
        <p className="text-muted-foreground text-xs">
          Las cuotas calculadas suman los importes finales de los jugadores del mes, con
          sus descuentos y devoluciones. Es el ingreso esperado e incluye las cuotas
          pendientes de pago.
        </p>
      </CardContent>
    </Card>
  );
}
