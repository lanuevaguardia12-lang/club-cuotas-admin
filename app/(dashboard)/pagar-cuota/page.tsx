import { SectionHeader } from "@/components/layout/section-header";
import { ReceiptLinks } from "@/components/player-payment/receipt-links";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import { PaymentReceiptsStore } from "@/services/database/payment-receipts-store";
import { PlayerPaymentForm } from "@/components/player-payment/player-payment-form";
import { formatPaymentAmount, paymentPeriodLabel } from "@/lib/player-payment";
export const dynamic = "force-dynamic";
export default async function PlayerPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirectTo=/pagar-cuota");
  if (user.role !== "player") return <p>Esta pantalla es exclusiva para jugadores.</p>;
  const params = await searchParams;
  const service = getDataService();
  let data;
  let settings;
  try {
    [data, settings] = await Promise.all([
      service.getPlayerPaymentData(user),
      service.getAppSettings().catch(() => null),
    ]);
  } catch {
    return (
      <section className="mx-auto grid max-w-xl gap-3">
        <SectionHeader eyebrow="Mi cuota" title="Pagar cuotas" />
        <p>No pudimos obtener tu deuda en este momento. Intentá nuevamente.</p>
        <Link href="/mi-cuota" className="text-primary">
          Volver a mi cuota
        </Link>
      </section>
    );
  }
  return (
    <main className="mx-auto grid w-full max-w-2xl min-w-0 gap-6">
      <SectionHeader
        eyebrow={
          <Link href="/mi-cuota" className="inline-block py-2 hover:underline">
            ← Volver a mi cuota
          </Link>
        }
        title={data.playerName}
        description="Pago de cuotas"
      />
      <PlayerPaymentForm
        data={data}
        initialPeriod={params.period}
        paymentAlias={settings?.settings.paymentAlias ?? ""}
      />
      <Suspense
        fallback={
          <p className="text-muted-foreground text-sm">Cargando tus últimos pagos…</p>
        }
      >
        <PaymentHistory playerId={data.playerId} userId={user.id} />
      </Suspense>
    </main>
  );
}

async function PaymentHistory({
  playerId,
  userId,
}: {
  playerId: string;
  userId: string;
}) {
  let receipts;
  try {
    receipts = await new PaymentReceiptsStore().forPlayer(playerId);
  } catch {
    return (
      <p className="text-muted-foreground text-sm">
        No pudimos cargar tus últimos comprobantes.
      </p>
    );
  }
  return receipts.length ? (
    <section className="border-border bg-card min-w-0 rounded-2xl border p-4 sm:p-6">
      <h2 className="font-semibold">Tus últimos pagos</h2>
      <ul className="mt-3 divide-y">
        {receipts
          .filter((r) => r.userId === userId)
          .map((receipt) => (
            <li
              key={receipt.id}
              className="flex min-w-0 flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <p className="font-medium tabular-nums">
                  {formatPaymentAmount(receipt.totalCents)}
                </p>
                <p className="text-muted-foreground text-xs break-words">
                  {receipt.quotas.map((q) => paymentPeriodLabel(q.period)).join(" · ")}
                </p>
              </div>
              <ReceiptLinks
                url={`/api/payment-receipts/${receipt.id}`}
                hasSecond={Boolean(receipt.secondReceipt)}
              />
            </li>
          ))}
      </ul>
    </section>
  ) : null;
}
