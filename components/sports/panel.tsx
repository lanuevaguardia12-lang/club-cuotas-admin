import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import styles from "./panel.module.css";

interface SportsPanelProps {
  title: string;
  subtitle?: ReactNode;
  action?: ReactNode;
  feature?: ReactNode;
  children?: ReactNode;
  stadium?: boolean;
}

/** Encabezado deportivo y bandeja de acciones compartidos por Inicio, Fixture y Mi cuota. */
export function SportsPanel({
  title,
  subtitle,
  action,
  feature,
  children,
  stadium,
}: SportsPanelProps) {
  return (
    <section className={cn(styles.panel, "club-card-enter")}>
      <header className={cn(styles.head, stadium && styles.stadium)}>
        <div className={styles.heading}>
          <h2>{title}</h2>
          {action}
        </div>
        {subtitle && <div className={styles.subtitle}>{subtitle}</div>}
        {feature}
      </header>
      {children && <div className={styles.body}>{children}</div>}
    </section>
  );
}
