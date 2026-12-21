import { SectionHeader } from "@/components/layout/section-header";
import { PaymentReceiptsStore } from "@/services/database/payment-receipts-store";
import { financeDatabaseEnabled } from "@/services/database/finance-store";
import { redirect } from "next/navigation";
import { CreditCard, Landmark, WalletCards } from "lucide-react";
import { CreateCheckoutForm } from "@/components/payments/create-checkout-form";
import { EmptySection } from "@/components/layout/empty-section";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import { MetricCard } from "@/components/payments/metric-card";
import { RecentPayments } from "@/components/payments/recent-payments";
import { PlayerReceipts } from "@/components/payments/player-receipts";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!hasPermission(user, "payments:manage")) {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Pagos"
        description="Tu rol no tiene permisos para administrar integraciones de pago."
      />
    );
  }

  const [premium, receipts] = await Promise.all([
    getDataService().getPremiumData(),
    financeDatabaseEnabled() ? new PaymentReceiptsStore().recent() : [],
  ]);

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Finanzas"
        title="Integraciones de pago"
        description="Enlaces de pago, webhooks y conciliación de Mercado Pago y Stripe."
      />

      <section className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          title="Pendientes"
          value={premium.summary.pendingPayments}
          detail="Checkout creado o pendiente"
          icon={<WalletCards className="size-4" aria-hidden="true" />}
        />
        <MetricCard
          title="Aprobados"
          value={premium.summary.approvedPayments}
          detail="Pagos confirmados"
          icon={<Landmark className="size-4" aria-hidden="true" />}
        />
        <MetricCard
          title="Registros"
          value={premium.payments.length}
          detail="Eventos de pago guardados"
          icon={<CreditCard className="size-4" aria-hidden="true" />}
        />
      </section>

      <PlayerReceipts receipts={receipts} />
      <section className="grid gap-4 xl:grid-cols-[420px_minmax(0,1fr)]">
        <CreateCheckoutForm />

        <RecentPayments payments={premium.payments} />
      </section>
    </main>
  );
}
