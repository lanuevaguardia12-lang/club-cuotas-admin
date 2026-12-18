import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type CashFlowMonthlyPoint } from "@/types/dashboard";
import { formatPeriod } from "@/lib/fee-calculator/format";
import { SummaryItem } from "@/components/cash-flow/summary-item";

export function CashFlowGeneralSummary({
  annual,
  nextCriticalMonth,
}: {
  annual: CashFlowMonthlyPoint[];
  nextCriticalMonth?: CashFlowMonthlyPoint;
}) {
  const totalIncome = annual.reduce((total, point) => total + point.ingresos, 0);
  const totalExpenses = annual.reduce((total, point) => total + point.gastos, 0);
  const annualBalance = totalIncome - totalExpenses;
  const finalBalance = annual.at(-1)?.cashBalance ?? 0;
  const positiveMonths = annual.filter((point) => point.balance >= 0).length;
  const state =
    finalBalance < 0
      ? {
          detail: "El año proyecta caja negativa si se mantiene este escenario.",
          label: "Riesgo de caja",
          variant: "danger" as const,
        }
      : annualBalance < 0
        ? {
            detail: "El año pierde plata, pero la caja final sigue positiva.",
            label: "Año deficitario",
            variant: "warning" as const,
          }
        : {
            detail: "El año cierra con resultado positivo.",
            label: "Caja sana",
            variant: "success" as const,
          };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle>Resumen operativo general</CardTitle>
          <Badge variant={state.variant}>{state.label}</Badge>
        </div>
        <p className="text-muted-foreground text-sm">{state.detail}</p>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <SummaryItem label="Ingresos año" value={totalIncome} />
        <SummaryItem label="Gastos año" value={totalExpenses} mode="expense" />
        <SummaryItem label="Resultado año" value={annualBalance} mode="signed" />
        <SummaryItem label="Saldo final año" value={finalBalance} mode="signed" strong />
        <div className="border-border bg-background rounded-md border p-3">
          <p className="text-muted-foreground text-xs font-medium">Meses positivos</p>
          <p className="mt-2 text-lg font-semibold">
            {positiveMonths}/{annual.length}
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {nextCriticalMonth
              ? `Primer alerta: ${formatPeriod(nextCriticalMonth.period)}`
              : "Sin meses con caja negativa"}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
