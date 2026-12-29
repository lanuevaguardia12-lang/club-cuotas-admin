import { ChevronDown, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

interface AccountTotalsProps {
  title: string;
  icon: LucideIcon;
  balance: string;
  label: string;
  items: { label: string; value: string }[];
  children: ReactNode;
}

/** Muestra el saldo primero. Los importes ya vienen formateados en su unidad de origen. */
export function AccountTotals({
  title,
  icon: Icon,
  balance,
  label,
  items,
  children,
}: AccountTotalsProps) {
  return (
    <Card className="self-start">
      <details className="group/account">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-4">
          <span className="bg-secondary text-secondary-foreground grid size-9 shrink-0 place-items-center rounded-xl">
            <Icon aria-hidden className="size-[18px]" />
          </span>
          <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="grid">
              <span className="text-sm font-semibold">{title}</span>
              <span className="text-muted-foreground text-xs">{label}</span>
            </span>
            <strong className="font-[family-name:var(--club-display)] text-[22px] font-normal wrap-anywhere">
              {balance}
            </strong>
          </span>
          <ChevronDown
            aria-hidden
            className="size-4 shrink-0 group-open/account:rotate-180"
          />
        </summary>
        <div className="grid gap-3 border-t p-4 text-sm">
          <dl className="grid gap-2">
            {items.map(({ label, value }) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-2">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          {children}
        </div>
      </details>
    </Card>
  );
}
