import { formatCurrency } from "@/lib/fee-calculator/format";

export function SummaryItem({
  label,
  mode = "positive",
  strong = false,
  value,
}: {
  label: string;
  mode?: "positive" | "expense" | "signed";
  strong?: boolean;
  value: number;
}) {
  const signedTone =
    value < 0
      ? "text-destructive"
      : value > 0
        ? "text-emerald-700 dark:text-emerald-300"
        : "text-muted-foreground";
  const tone =
    mode === "expense"
      ? value > 0
        ? "text-destructive"
        : "text-muted-foreground"
      : mode === "signed"
        ? signedTone
        : value > 0
          ? "text-emerald-700 dark:text-emerald-300"
          : "text-muted-foreground";

  return (
    <div className="border-border bg-background rounded-md border p-3">
      <p className="text-muted-foreground text-xs font-medium">{label}</p>
      <p className={`mt-2 text-lg ${strong ? "font-bold" : "font-semibold"} ${tone}`}>
        {formatCurrency(mode === "expense" ? -value : value)}
      </p>
    </div>
  );
}
