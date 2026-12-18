import { formatCurrency } from "@/lib/fee-calculator/format";

export function ConceptBreakdown({
  isExpense = false,
  rows,
  title,
}: {
  isExpense?: boolean;
  rows: Array<{ amount: number; concept: string }>;
  title: string;
}) {
  return (
    <div className="border-border bg-background rounded-md border">
      <div className="border-border flex items-center justify-between border-b px-3 py-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        <span className="text-muted-foreground text-xs">{rows.length} conceptos</span>
      </div>
      {rows.length === 0 ? (
        <p className="text-muted-foreground px-3 py-4 text-sm">Sin movimientos.</p>
      ) : (
        <div className="divide-border divide-y">
          {rows.map((row) => (
            <div
              key={row.concept}
              className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
            >
              <span className="min-w-0 truncate">{row.concept}</span>
              <span
                className={
                  isExpense
                    ? "text-destructive font-semibold"
                    : "font-semibold text-emerald-700 dark:text-emerald-300"
                }
              >
                {formatCurrency(isExpense ? -row.amount : row.amount)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
