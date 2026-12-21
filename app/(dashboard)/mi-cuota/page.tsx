import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";
import { BadgeDollarSign } from "lucide-react";
import { EmptySection } from "@/components/layout/empty-section";
import {
  FormsRefreshButton,
  MyFeePullToRefresh,
} from "@/components/players/my-fee-refresh";
import { PaymentFormButton } from "@/components/players/payment-form-button";
import { PlayerFeeAccount } from "@/components/players/player-fee-account";
import { PlayerFundraisingAccount } from "@/components/players/player-fundraising-account";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getCurrentUser } from "@/lib/auth/session";
import {
  findPlayerProfileForUser,
  formatPeriod,
  getCurrentPeriod,
  getPlayerLookupCandidates,
  parseYear,
} from "@/lib/player-profile";
import { getDataService } from "@/services/data-service";
import { logServerError } from "@/lib/log-server-error";
import { PaymentAliasPanel } from "@/components/my-fee/payment-alias-panel";
import { MonthPreviewCard } from "@/components/my-fee/month-preview";
import { HistoricalMonthsCard } from "@/components/my-fee/historical-months";
import { monthStatusLabels } from "@/components/my-fee/month-status";
import { UndefinedQuotaNotice } from "@/components/my-fee/undefined-quota-notice";
import { CurrentQuotaAttendanceSummary } from "@/components/my-fee/attendance-summary";
import {
  isPayablePendingMonth,
  findPreviousMonth,
  findNextMonth,
} from "@/lib/player-payment/months";
import { Metric } from "@/components/my-fee/metric";

export const dynamic = "force-dynamic";

interface MyFeePageProps {
  searchParams: Promise<{
    year?: string;
  }>;
}

export default async function MyFeePage({ searchParams }: MyFeePageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?redirectTo=/mi-cuota");
  }

  const playerLookups = getPlayerLookupCandidates(user);

  if (user.role !== "player" || playerLookups.length === 0) {
    return (
      <EmptySection
        eyebrow="Acceso de jugador"
        title="Mi cuota"
        description="Esta vista esta pensada para usuarios jugadores asociados a un jugador del plantel."
      />
    );
  }

  const params = await searchParams;
  const selectedYear = parseYear(params.year);
  const dataService = getDataService();
  const [profile, settingsData] = await Promise.all([
    findPlayerProfileForUser(user, selectedYear),
    dataService.getAppSettings(),
  ]);

  if (!profile) {
    return (
      <EmptySection
        eyebrow="Jugador no encontrado"
        title="Mi cuota"
        description="No encontramos un jugador asociado a este usuario. Revisá que el playerId o el nombre configurado en AUTH_USERS_JSON coincida con el ABM de jugadores."
      />
    );
  }

  const accountStatement = await dataService
    .getPlayerAccountStatement(profile.id)
    .catch((error) => {
      logServerError("player-payment.statement_failed", error);
      return null;
    });

  const paymentAlias = settingsData.settings.paymentAlias;
  const currentPeriod = getCurrentPeriod();
  const currentMonth =
    profile.months.find((month) => month.period === currentPeriod) ??
    profile.months.find((month) => month.period.endsWith(`-${currentPeriod.slice(5)}`));
  const sortedMonths = [...profile.months].sort((left, right) =>
    left.period.localeCompare(right.period),
  );
  const focusedPeriod = currentMonth?.period ?? currentPeriod;
  const previousMonth = findPreviousMonth(sortedMonths, focusedPeriod);
  const nextMonth = findNextMonth(sortedMonths, focusedPeriod);
  const pendingMonths = profile.months.filter((month) =>
    isPayablePendingMonth(month, currentPeriod),
  );
  const pendingHistoricalMonths = sortedMonths.filter(
    (month) =>
      isPayablePendingMonth(month, currentPeriod) &&
      month.period !== currentMonth?.period,
  );

  return (
    <main className="grid gap-6">
      <MyFeePullToRefresh />
      <SectionHeader
        eyebrow="Jugador"
        title="Mi cuota"
        description="Consultá tus pagos, el historial anual y los avisos del club."
      />

      <section className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BadgeDollarSign className="text-primary size-5" />
              {profile.name}
            </CardTitle>
            <p className="text-muted-foreground text-sm">{profile.category}</p>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-3">
              <Metric
                label="Cuota actual"
                value={currentMonth?.amount ?? "-"}
                detail={
                  currentMonth
                    ? currentMonth.quotaStatus === "undefined"
                      ? `Monto parcial · ${formatPeriod(currentMonth.period)}`
                      : formatPeriod(currentMonth.period)
                    : "Sin datos"
                }
              />
              <Metric
                label="Estado"
                value={
                  currentMonth
                    ? currentMonth.quotaStatus === "undefined"
                      ? "Cuota sin definir"
                      : monthStatusLabels[currentMonth.status]
                    : "Sin datos"
                }
                detail={
                  currentMonth?.quotaStatus === "undefined"
                    ? currentMonth.quotaStatusReason || "Faltan datos del calculador."
                    : currentMonth?.paidAt || currentMonth?.dueDate || "-"
                }
                tone={
                  currentMonth?.quotaStatus === "undefined"
                    ? "warning"
                    : currentMonth?.status === "paid"
                      ? "success"
                      : "danger"
                }
              />
              <Metric
                label="Pendientes"
                value={pendingMonths.length > 0 ? String(pendingMonths.length) : "Al día"}
                detail={
                  pendingMonths.length > 0
                    ? "Cuotas definidas sin pagar"
                    : "Sin cuotas pendientes"
                }
                tone={pendingMonths.length > 0 ? "danger" : "success"}
              />
            </div>
            {currentMonth?.matchSummary ? (
              <CurrentQuotaAttendanceSummary
                currentPeriod={currentMonth.period}
                summary={currentMonth.matchSummary}
              />
            ) : null}
            <PaymentAliasPanel alias={paymentAlias} />
            {currentMonth?.quotaStatus === "undefined" ? (
              <UndefinedQuotaNotice month={currentMonth} />
            ) : currentMonth?.status === "unpaid" ? (
              <div className="flex flex-col gap-2 rounded-md border border-dashed p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium">¿Ya hiciste el pago?</p>
                  <p className="text-muted-foreground text-xs">
                    Elegí qué cuotas pagar y cargá tu comprobante para{" "}
                    {formatPeriod(currentMonth.period)}.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <PaymentFormButton
                    period={currentMonth.period}
                    playerName={profile.name}
                  />
                  <FormsRefreshButton />
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <PlayerFeeAccount statement={accountStatement} receipts={[]} />
      <PlayerFundraisingAccount account={profile.fundraisingAccount} />

      <section className="grid gap-4 lg:grid-cols-2">
        <MonthPreviewCard
          currentPeriod={currentPeriod}
          emptyText="No hay una cuota posterior cargada."
          icon="next"
          month={nextMonth}
          playerName={profile.name}
          title="Siguiente cuota"
        />
        <MonthPreviewCard
          currentPeriod={currentPeriod}
          emptyText="No hay una cuota anterior cargada."
          icon="previous"
          month={previousMonth}
          playerName={profile.name}
          title="Cuota anterior"
        />
      </section>

      <HistoricalMonthsCard
        currentPeriod={currentMonth?.period}
        months={sortedMonths}
        pendingCount={pendingHistoricalMonths.length}
        paymentAlias={paymentAlias}
        playerName={profile.name}
        year={profile.year}
      />
    </main>
  );
}
