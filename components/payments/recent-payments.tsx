import { Link2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { type PaymentStatus, type PaymentRecord } from "@/types/premium";

export function RecentPayments({ payments }: { payments: PaymentRecord[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pagos recientes</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        {payments.slice(0, 20).map((payment) => (
          <div
            key={`${payment.provider}-${payment.externalId}-${payment.updatedAt}`}
            className="border-border bg-background rounded-lg border p-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="font-medium">{payment.playerName}</p>
                <p className="text-muted-foreground mt-1 text-sm">
                  {payment.period} · {payment.provider} · {payment.externalId}
                </p>
              </div>
              <Badge variant={paymentStatusVariant(payment.status)}>
                {payment.status}
              </Badge>
            </div>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold">
                {formatCurrency(payment.amount, payment.currency)}
              </p>
              {payment.checkoutUrl ? (
                <a
                  href={payment.checkoutUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-primary inline-flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
                >
                  <Link2 className="size-4" aria-hidden="true" />
                  Abrir checkout
                </a>
              ) : null}
            </div>
          </div>
        ))}
        {payments.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            Todavia no hay pagos registrados.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
function paymentStatusVariant(status: PaymentStatus) {
  if (status === "approved" || status === "paid") {
    return "success";
  }

  if (status === "rejected" || status === "cancelled") {
    return "danger";
  }

  if (status === "pending" || status === "created") {
    return "warning";
  }

  return "secondary";
}

function formatCurrency(value: number, currency: string) {
  return new Intl.NumberFormat("es-AR", {
    currency,
    maximumFractionDigits: 0,
    style: "currency",
  }).format(value);
}
