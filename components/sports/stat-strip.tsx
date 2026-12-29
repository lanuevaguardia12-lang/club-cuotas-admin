import { cn } from "@/lib/utils";
import styles from "./stat-strip.module.css";

interface Statistic {
  label: string;
  value?: number | string;
}

/** La ausencia de un dato se distingue de un resultado de cero. */
export function StatStrip({
  items,
  className,
}: {
  items: Statistic[];
  className?: string;
}) {
  return (
    <dl className={cn(styles.strip, className)}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
