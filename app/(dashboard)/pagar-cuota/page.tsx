import Link from "next/link";
import { SectionHeader } from "@/components/layout/section-header";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import { PlayerPaymentForm } from "@/components/player-payment/player-payment-form";
import { logServerError } from "@/lib/log-server-error";
import { PaymentHistory } from "@/components/player-payment/payment-history";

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
      service.getAppSettings().catch((error) => {
        logServerError("player-payment.settings_failed", error);
        return null;
      }),
    ]);
  } catch (error) {
    logServerError("player-payment.quote_failed", error);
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
