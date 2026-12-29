import type { ReactNode } from "react";
import { FormsRefreshButton } from "@/components/players/my-fee-refresh";
import { formatPeriod } from "@/lib/player-profile";
import type { PlayerYearMonth } from "@/types/dashboard";
import { monthStatusLabels } from "./month-status";
import styles from "./fee-panel.module.css";

interface FeePanelProps {
  month?: PlayerYearMonth;
  currentPeriod: string;
  children: ReactNode;
}

/** Comparte el resumen mensual y deja las acciones a cada pantalla. */
export function FeePanel({ month, currentPeriod, children }: FeePanelProps) {
  const partial = month?.quotaStatus === "undefined";
  const future = month && month.period > currentPeriod && month.status !== "paid";
  return (
    <section className={styles.panel}>
      <header className={styles.balance}>
        <div className={styles.top}>
          <h2>
            Mi cuota{" "}
            <span>{month ? formatPeriod(month.period) : "Sin cuotas cargadas"}</span>
          </h2>
          <FormsRefreshButton className="rounded-full border-white/20 bg-transparent text-white hover:bg-white/15 hover:text-white" />
        </div>
        <div className={styles.amount}>
          <strong>{month?.amount || "—"}</strong>
          {month && (
            <span data-paid={!partial && month.status === "paid"}>
              {partial
                ? "Monto parcial"
                : future
                  ? "Cuota futura"
                  : monthStatusLabels[month.status]}
            </span>
          )}
        </div>
        {month && !partial && (month.paidAt || month.dueDate) && (
          <p>
            {month.paidAt ? "Pagada el " + month.paidAt : "Vence el " + month.dueDate}
          </p>
        )}
      </header>
      <div className={styles.actions}>{children}</div>
    </section>
  );
}
