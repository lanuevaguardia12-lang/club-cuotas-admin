import { SectionHeader } from "@/components/layout/section-header";

import { FeeCalculatorContent } from "@/components/fee-calculator/fee-calculator-content";
import { assertPermission, hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";

export const dynamic = "force-dynamic";

interface FeeCalculatorPageProps {
  searchParams: Promise<{
    period?: string;
  }>;
}

export default async function FeeCalculatorPage({
  searchParams,
}: FeeCalculatorPageProps) {
  const params = await searchParams;
  const period = /^\d{4}-\d{2}$/.test(params.period ?? "") ? params.period : undefined;
  const user = await getCurrentUser();
  assertPermission(user, "fee-calculator:manage");
  const data = await getDataService().getFeeCalculatorData(period);

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Finanzas"
        title="Calculador de cuota"
        status={data.source.status}
        description="Costos, canchas, asistencias y devoluciones de cada período."
      />

      <FeeCalculatorContent
        data={data}
        canMaintain={hasPermission(user, "maintenance:manage")}
      />

      {data.source.status === "error" ? (
        <section className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
          {data.source.message}
        </section>
      ) : null}
    </main>
  );
}
