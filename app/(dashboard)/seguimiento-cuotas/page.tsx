import { AlertTriangle, CheckCircle2, Clock3, Send, UsersRound } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { DashboardPeriodSelector } from "@/components/dashboard/dashboard-period-selector";
import { PlayersTable } from "@/components/dashboard/players-table";
import { RunWhatsAppReminderBotButton } from "@/components/dashboard/run-whatsapp-reminder-bot-button";
import { SendPendingNotificationsButton } from "@/components/dashboard/send-pending-notifications-button";
import { EmptySection } from "@/components/layout/empty-section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { formatPeriod, getCurrentPeriod } from "@/lib/player-profile";
import { getDataService } from "@/services/data-service";
import type { PlayerPaymentStatus, PlayerTableRow } from "@/types/dashboard";

export const dynamic = "force-dynamic";

interface FeeTrackingPageProps {
  searchParams: Promise<{
    period?: string;
  }>;
}

export default async function FeeTrackingPage({ searchParams }: FeeTrackingPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!hasPermission(user, "notifications:manage")) {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Seguimiento de cuotas"
        description="Solo un administrador puede correr el bot y enviar notificaciones masivas."
      />
    );
  }

  const params = await searchParams;
  const period = /^\d{4}-(0[1-9]|1[0-2])$/.test(params.period ?? "")
    ? params.period!
    : getCurrentPeriod();
  const dataService = getDataService();
  const requestedPeriods = [period, ...getPreviousPeriods(period)];
  const dashboards = await dataService.getDashboardDataForPeriods(requestedPeriods);
  const [dashboard, ...previousDashboards] = dashboards;
  const counts = countPlayersByPaymentStatus(dashboard.players);
  const periodLabel = formatPeriod(dashboard.period);
  const unpaidMonths = previousDashboards
    .map((previousDashboard) => ({
      period: previousDashboard.period,
      players: previousDashboard.players.filter(
        (player) => hasDefinedFee(player) && player.status !== "paid",
      ),
    }))
    .filter((month) => month.players.length > 0);

  return (
    <main className="grid gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-muted-foreground text-sm font-medium">Cuotas</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-normal sm:text-3xl">
            Seguimiento de cuotas
          </h1>
          <p className="text-muted-foreground mt-2 max-w-3xl text-sm">
            Estado del mes, notificaciones de cuota vencida y bot de WhatsApp para
            jugadores pendientes.
          </p>
        </div>
        <DashboardPeriodSelector period={dashboard.period} />
      </header>

      {unpaidMonths.length ? (
        <section
          aria-labelledby="unpaid-months-title"
          className="grid gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <div>
            <h2 id="unpaid-months-title" className="font-semibold">
              Tenés jugadores que no pagaron la cuota en estos meses
            </h2>
            <p className="mt-1 text-sm opacity-80">
              Seleccioná un mes para abrir su seguimiento y revisar quiénes siguen
              pendientes.
            </p>
          </div>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {unpaidMonths.map((month) => (
              <li key={month.period} className="rounded-md border border-current/15 p-3">
                <Link
                  href={`/seguimiento-cuotas?period=${month.period}`}
                  className="font-semibold underline underline-offset-4"
                >
                  {formatPeriod(month.period)} · {month.players.length} jugador
                  {month.players.length === 1 ? "" : "es"}
                </Link>
                <p className="mt-1 text-sm opacity-85">
                  {month.players
                    .slice(0, 5)
                    .map((player) => player.name)
                    .join(", ")}
                  {month.players.length > 5 ? ` y ${month.players.length - 5} más` : ""}
                </p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard
          title="Total jugadores"
          value={dashboard.players.length}
          detail={`${counts.withDefinedFee} con cuota definida`}
          icon={<UsersRound className="size-4" aria-hidden="true" />}
        />
        <MetricCard
          title="Pagados"
          value={counts.paid}
          detail="Cuota marcada como pagada"
          icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
          tone="success"
        />
        <MetricCard
          title="Pendientes"
          value={counts.pending}
          detail="Con cuota definida sin pagar"
          icon={<Clock3 className="size-4" aria-hidden="true" />}
          tone="warning"
        />
        <MetricCard
          title="Vencidos"
          value={counts.debt}
          detail="Deben recibir seguimiento"
          icon={<AlertTriangle className="size-4" aria-hidden="true" />}
          tone="danger"
        />
        <MetricCard
          title="Sin cuota"
          value={counts.withoutDefinedFee}
          detail={`Sin monto para ${periodLabel}`}
          icon={<AlertTriangle className="size-4" aria-hidden="true" />}
        />
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="text-primary size-5" aria-hidden="true" />
            Acciones del seguimiento
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(320px,1.1fr)]">
          <div className="border-border bg-background grid gap-3 rounded-md border p-4">
            <div>
              <h2 className="text-base font-semibold">Notificaciones push</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Envía el aviso de cuota vencida para el mes seleccionado.
              </p>
            </div>
            <SendPendingNotificationsButton period={dashboard.period} />
          </div>

          <div className="border-border bg-background grid gap-3 rounded-md border p-4">
            <div>
              <h2 className="text-base font-semibold">Bot de WhatsApp</h2>
              <p className="text-muted-foreground mt-1 text-sm">
                Abre WhatsApp local y muestra el avance jugador por jugador.
              </p>
            </div>
            <RunWhatsAppReminderBotButton period={dashboard.period} />
          </div>
        </CardContent>
      </Card>

      <PlayersTable rows={dashboard.players} period={dashboard.period} />

      {dashboard.source.status === "error" ? (
        <section className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
          {dashboard.source.message}
        </section>
      ) : null}
    </main>
  );
}

function MetricCard({
  detail,
  icon,
  title,
  tone = "neutral",
  value,
}: Readonly<{
  detail: string;
  icon: React.ReactNode;
  title: string;
  tone?: "danger" | "neutral" | "success" | "warning";
  value: number;
}>) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-muted-foreground text-sm font-medium">
          {title}
        </CardTitle>
        <div className={getMetricIconClassName(tone)}>{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
        <p className="text-muted-foreground mt-1 text-sm">{detail}</p>
      </CardContent>
    </Card>
  );
}

function getPreviousPeriods(period: string) {
  const [year, selectedMonth] = period.split("-").map(Number);
  return Array.from(
    { length: selectedMonth - 1 },
    (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`,
  );
}

function countPlayersByPaymentStatus(
  players: PlayerTableRow[],
): Record<PlayerPaymentStatus | "withDefinedFee" | "withoutDefinedFee", number> {
  return players.reduce(
    (counts, player) => {
      if (!hasDefinedFee(player)) {
        counts.withoutDefinedFee += 1;

        return counts;
      }

      counts.withDefinedFee += 1;
      counts[player.status] += 1;

      return counts;
    },
    {
      debt: 0,
      paid: 0,
      pending: 0,
      withDefinedFee: 0,
      withoutDefinedFee: 0,
    } satisfies Record<
      PlayerPaymentStatus | "withDefinedFee" | "withoutDefinedFee",
      number
    >,
  );
}

function hasDefinedFee(player: Pick<PlayerTableRow, "feeAmount" | "feeSource">) {
  return player.feeSource !== "none" && player.feeAmount > 0;
}

function getMetricIconClassName(tone: "danger" | "neutral" | "success" | "warning") {
  if (tone === "success") {
    return "rounded-md bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300";
  }

  if (tone === "warning") {
    return "rounded-md bg-amber-50 p-2 text-amber-700 dark:bg-amber-950 dark:text-amber-300";
  }

  if (tone === "danger") {
    return "rounded-md bg-rose-50 p-2 text-rose-700 dark:bg-rose-950 dark:text-rose-300";
  }

  return "bg-primary/10 text-primary rounded-md p-2";
}
