import { AccountTotals } from "@/components/my-fee/account-totals";
import { PiggyBank } from "lucide-react";
import type { FundraisingAccount } from "@/types/fundraising";

export function PlayerFundraisingAccount({ account }: { account?: FundraisingAccount }) {
  const movements = account?.movements ?? [];

  return (
    <AccountTotals
      title="Recaudaciones"
      icon={PiggyBank}
      label="Saldo a favor"
      balance={formatCurrency(account?.balance ?? 0)}
      items={[
        { label: "Total recaudado", value: formatCurrency(account?.totalCollected ?? 0) },
        {
          label: "Beneficios utilizados",
          value: formatCurrency(account?.totalUsed ?? 0),
        },
      ]}
    >
      <p className="text-muted-foreground text-xs">
        Podés usar el saldo a favor en próximas cuotas.
      </p>
      {movements.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          Todavía no hay movimientos de recaudación.
        </p>
      ) : (
        <div>
          <p className="font-medium">Movimientos ({movements.length})</p>
          <ol className="mt-3 grid gap-3">
            {movements.map((movement) => (
              <li
                key={movement.id}
                className="border-border grid gap-1 border-t pt-3 text-sm sm:grid-cols-[1fr_auto]"
              >
                <div>
                  <p className="font-medium">{movement.concept}</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {formatDate(movement.date)} ·{" "}
                    {movement.kind === "credit"
                      ? "Recaudación a favor"
                      : movement.kind === "reversal"
                        ? "Beneficio eliminado · saldo reintegrado"
                        : `Beneficio en cuota ${formatPeriod(movement.period)}`}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p
                    className={
                      movement.kind !== "benefit"
                        ? "text-primary font-semibold"
                        : "font-semibold"
                    }
                  >
                    {movement.kind === "benefit" ? "−" : "+"}
                    {formatCurrency(movement.amount)}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Saldo: {formatCurrency(movement.balance)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
    </AccountTotals>
  );
}
function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value: string) {
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es-AR", {
        timeZone: "America/Argentina/Buenos_Aires",
      }).format(date);
}

function formatPeriod(value: string) {
  const date = new Date(`${value}-15T12:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(date);
}
