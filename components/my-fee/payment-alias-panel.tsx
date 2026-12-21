import { PaymentAliasCopyButton } from "@/components/players/payment-alias-copy-button";

export function PaymentAliasPanel({ alias }: { alias?: string | null }) {
  const paymentAlias = alias?.trim();

  if (!paymentAlias) {
    return null;
  }

  return (
    <div className="border-primary/20 bg-primary/5 flex flex-col gap-3 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium">Alias para transferir</p>
        <p className="text-muted-foreground mt-1 truncate font-mono text-xs">
          {paymentAlias}
        </p>
      </div>
      <PaymentAliasCopyButton alias={paymentAlias} className="w-full sm:w-auto" />
    </div>
  );
}
