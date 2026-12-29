import { Card } from "@/components/ui/card";
import { MyFeePullToRefresh } from "@/components/players/my-fee-refresh";
import { CurrentFee } from "@/components/my-fee/current-fee";

import { redirect } from "next/navigation";
import { EmptySection } from "@/components/layout/empty-section";
import { PlayerFeeAccount } from "@/components/players/player-fee-account";
import { PlayerFundraisingAccount } from "@/components/players/player-fundraising-account";
import { getCurrentUser } from "@/lib/auth/session";
import {
  findPlayerProfileForUser,
  getCurrentPeriod,
  getPlayerLookupCandidates,
  parseYear,
} from "@/lib/player-profile";
import { getDataService } from "@/services/data-service";
import { logServerError } from "@/lib/log-server-error";
import { MonthPreviewCard } from "@/components/my-fee/month-preview";
import { HistoricalMonthsCard } from "@/components/my-fee/historical-months";
import {
  isPayablePendingMonth,
  findPreviousMonth,
  findNextMonth,
} from "@/lib/player-payment/months";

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
    <main className="grid min-w-0 gap-4">
      <MyFeePullToRefresh />
      <h1 className="sr-only">Mi cuota</h1>
      <CurrentFee
        month={currentMonth}
        currentPeriod={currentPeriod}
        name={profile.name}
        category={profile.category}
        pending={pendingMonths.length}
        alias={paymentAlias}
      />
      <section className="grid min-w-0 gap-4 lg:grid-cols-2">
        <PlayerFeeAccount statement={accountStatement} receipts={[]} />
        <PlayerFundraisingAccount account={profile.fundraisingAccount} />
      </section>
      <Card className="grid min-w-0 lg:grid-cols-2 [&>article+article]:border-t lg:[&>article+article]:border-t-0 lg:[&>article+article]:border-l">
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
        <HistoricalMonthsCard
          currentPeriod={currentMonth?.period}
          months={sortedMonths}
          pendingCount={pendingHistoricalMonths.length}
          paymentAlias={paymentAlias}
          playerName={profile.name}
          year={profile.year}
        />
      </Card>
    </main>
  );
}
