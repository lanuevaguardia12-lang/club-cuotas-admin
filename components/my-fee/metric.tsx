export function Metric({
  detail,
  label,
  tone = "neutral",
  value,
}: {
  detail: string;
  label: string;
  tone?: "neutral" | "success" | "danger" | "warning";
  value: string;
}) {
  const toneClass =
    tone === "success"
      ? "text-emerald-700 dark:text-emerald-300"
      : tone === "danger"
        ? "text-destructive"
        : tone === "warning"
          ? "text-[#8a7200] dark:text-[#f4ce0f]"
          : "text-foreground";

  return (
    <div className="border-border bg-background flex aspect-square flex-col justify-between rounded-md border p-3 sm:p-4">
      <p className="text-muted-foreground text-xs leading-snug font-medium">{label}</p>
      <p className={`text-lg font-semibold break-words sm:text-xl ${toneClass}`}>
        {value}
      </p>
      <p className="text-muted-foreground text-xs leading-snug">{detail}</p>
    </div>
  );
}
