import { Receipt } from "lucide-react";
import { redirect } from "next/navigation";

import { PlayerQuotaExpensesManager } from "@/components/cash-flow/player-quota-expenses-manager";
import { EmptySection } from "@/components/layout/empty-section";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";

export const dynamic = "force-dynamic";

export default async function ExpensesPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!hasPermission(user, "player-expenses:manage")) {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Gastos"
        description="Solo un administrador puede registrar gastos pagados por jugadores."
      />
    );
  }

  const dataService = getDataService();
  const [playersData, teamsData, expenses] = await Promise.all([
    dataService.getPlayersData(),
    dataService.getTeamsData().catch(() => ({ teams: [] })),
    dataService.getPlayerQuotaExpenses().catch(() => []),
  ]);

  return (
    <main className="grid gap-6">
      <header>
        <p className="text-muted-foreground text-sm font-medium">Finanzas</p>
        <h1 className="mt-2 flex items-center gap-2 text-2xl font-semibold tracking-normal sm:text-3xl">
          <Receipt className="text-primary size-7" aria-hidden="true" />
          Gastos
        </h1>
        <p className="text-muted-foreground mt-2 max-w-2xl text-sm">
          Consultá los gastos cargados y administrá cada movimiento. Los gastos pagados
          por jugadores se descuentan de su próxima cuota.
        </p>
      </header>

      {playersData.source.status === "error" ? (
        <section className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
          {playersData.source.message}
        </section>
      ) : null}

      <PlayerQuotaExpensesManager
        date={getArgentinaToday()}
        expenses={expenses}
        players={playersData.players.map(({ id, name, status }) => ({
          id,
          name,
          status,
        }))}
        rivals={teamsData.teams.map(({ id, name }) => ({ id, name }))}
      />
    </main>
  );
}

function getArgentinaToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
  }).formatToParts(new Date());
  const values = new Map(parts.map((part) => [part.type, part.value]));

  return `${values.get("year")}-${values.get("month")}-${values.get("day")}`;
}
