import { PaymentAliasCopyButton } from "@/components/players/payment-alias-copy-button";

export function PaymentAliasPanel({ alias }: { alias?: string | null }) {
  const paymentAlias = alias?.trim();
  if (!paymentAlias) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="min-w-0 font-mono text-sm wrap-anywhere">{paymentAlias}</span>
      <PaymentAliasCopyButton alias={paymentAlias} size="sm" variant="secondary" />
    </div>
  );
}
