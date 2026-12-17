import { SectionHeader } from "@/components/layout/section-header";
import { WalletCards } from "lucide-react";

import { CashFlowContent } from "@/components/cash-flow/cash-flow-content";
import { assertPermission, hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import type { CashFlowScenario } from "@/types/dashboard";

export const dynamic = "force-dynamic";

export default async function CashFlowPage({
  searchParams,
}: {
  searchParams?: Promise<{
    period?: string;
    scenario?: string;
  }>;
}) {
  const user = await getCurrentUser();
  assertPermission(user, "cash-flow:read");
  const params = await searchParams;
  const period = /^\d{4}-\d{2}$/.test(params?.period ?? "") ? params?.period : undefined;
  const scenario: CashFlowScenario = params?.scenario === "draft" ? "draft" : "real";
  const dataService = getDataService();
  const [cashFlow, roster] = await Promise.all([
    dataService.getCashFlowData(period),
    dataService.getPlayersData(),
  ]);

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Finanzas"
        title="Cash Flow"
        status={cashFlow.source.status}
        description="Ingresos, gastos, balance y saldo del club."
      />

      <CashFlowContent
        canWrite={hasPermission(user, "cash-flow:write")}
        data={cashFlow}
        initialScenario={scenario}
        players={roster.players.map(({ id, name, status }) => ({ id, name, status }))}
        playersError={
          roster.source.status === "error" ? roster.source.message : undefined
        }
      />

      {cashFlow.source.status === "error" ? (
        <section className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
          {cashFlow.source.message}
        </section>
      ) : null}

      {cashFlow.source.status !== "ready" ? (
        <section className="border-border bg-card grid min-h-64 place-items-center rounded-lg border border-dashed p-6 text-center">
          <div className="max-w-sm">
            <div className="bg-muted mx-auto grid size-12 place-items-center rounded-lg">
              <WalletCards className="text-muted-foreground size-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-semibold">{cashFlow.emptyState.title}</h2>
            <p className="text-muted-foreground mt-2 text-sm">
              {cashFlow.emptyState.description}
            </p>
            <p className="text-muted-foreground mt-4 text-xs">
              Cache: {cashFlow.source.revalidateSeconds}s
            </p>
          </div>
        </section>
      ) : null}
    </main>
  );
}
