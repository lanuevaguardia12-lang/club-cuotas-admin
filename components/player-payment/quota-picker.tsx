import { formatPaymentAmount, paymentPeriodLabel } from "@/lib/player-payment/format";
import { type PayableQuota } from "@/types/player-payment";

export function QuotaPicker({
  available,
  selected,
  onChange,
}: {
  available: PayableQuota[];
  selected: string[];
  onChange: (periods: string[]) => void;
}) {
  const allSelected = available.every((q) => selected.includes(q.period));
  return (
    <section className="bg-card border-border min-w-0 rounded-2xl border p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">¿Qué cuotas vas a pagar?</h2>
        <button
          type="button"
          className="text-primary min-h-11 text-sm font-medium"
          onClick={() => {
            onChange(allSelected ? [] : available.map((q) => q.period));
          }}
        >
          {allSelected ? "Quitar selección" : "Seleccionar todas"}
        </button>
      </div>
      <div className="mt-2 grid gap-2">
        {available.map((quota) => (
          <label
            key={quota.period}
            className={`flex min-h-16 min-w-0 cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors ${selected.includes(quota.period) ? "border-primary bg-primary/5" : "border-border"}`}
          >
            <input
              type="checkbox"
              className="accent-primary size-5 shrink-0"
              checked={selected.includes(quota.period)}
              onChange={(event) => {
                onChange(
                  event.target.checked
                    ? [...selected, quota.period]
                    : selected.filter((p) => p !== quota.period),
                );
              }}
            />
            <span className="min-w-0 flex-1 text-sm break-words capitalize">
              {paymentPeriodLabel(quota.period)}
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums sm:text-base">
              {formatPaymentAmount(quota.amountCents)}
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
