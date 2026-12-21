import { getCurrentUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { EmptySection } from "@/components/layout/empty-section";
import {
  parseTypeFilter,
  parseStatusFilter,
  typeFilters,
  buildFilterHref,
  statusFilters,
} from "@/lib/notifications/audit/filters";
import { getDataService } from "@/services/data-service";
import { isWhatsAppBotNotification } from "@/lib/whatsapp-bot";
import { logServerError } from "@/lib/log-server-error";
import { type AccountUser } from "@/types/account";
import { AnnualMvpStore } from "@/services/database/annual-mvp-store";
import { buildNotificationAuditRows } from "@/lib/notifications/audit/rows";
import { getArgentinaCurrentPeriod } from "@/lib/notifications/date";
import { SectionHeader } from "@/components/layout/section-header";
import { NotificationComposer } from "@/components/notifications/notification-composer";
import { MetricCard } from "@/components/notifications/metric-card";
import {
  Bell,
  CheckCircle2,
  CircleAlert,
  MessageCircleWarning,
  Filter,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { NotificationManualRunPanel } from "@/components/notifications/manual-notification-runner";
import { FilterBar } from "@/components/notifications/filter-bar";
import { NotificationAuditList } from "@/components/notifications/audit-list";

export const dynamic = "force-dynamic";

interface NotificationsPageProps {
  searchParams: Promise<{
    estado?: string;
    tipo?: string;
  }>;
}

export default async function NotificationsPage({
  searchParams,
}: NotificationsPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Notificaciones"
        description="Solo un administrador puede ver el estado de las notificaciones."
      />
    );
  }

  const params = await searchParams;
  const selectedType = parseTypeFilter(params.tipo);
  const selectedStatus = parseStatusFilter(params.estado);
  const dataService = getDataService();
  const [notifications, playersData, accounts, annualMvpYears] = await Promise.all([
    dataService
      .getNotifications()
      .then((items) =>
        items.filter((notification) => !isWhatsAppBotNotification(notification)),
      )
      .catch((error) => {
        logServerError("notification.source_failed", error);
        return [];
      }),
    dataService.getPlayersData().catch((error) => {
      logServerError("notification.source_failed", error);
      return null;
    }),
    dataService.getAccountUsers().catch((error) => {
      logServerError("notification.source_failed", error);
      return [] as AccountUser[];
    }),
    selectedType === "annual-mvp"
      ? new AnnualMvpStore()
          .list()
          .then((surveys) =>
            surveys.filter((survey) => !survey.closed).map((survey) => survey.year),
          )
          .catch((error) => {
            logServerError("notification.source_failed", error);
            return null;
          })
      : null,
  ]);
  const rows = buildNotificationAuditRows(
    notifications,
    playersData?.players ?? [],
    accounts,
  );
  const filteredRows = rows.filter(
    (row) =>
      (selectedType === "all" || row.group === selectedType) &&
      (selectedStatus === "all" || row.status === selectedStatus),
  );
  const sentCount = rows.filter((row) => row.status === "sent").length;
  const failedCount = rows.filter((row) => row.status === "failed").length;
  const noSubscriptionCount = rows.filter(
    (row) => row.status === "no_subscription",
  ).length;
  const currentPeriod = getArgentinaCurrentPeriod();

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Administración"
        title="Notificaciones"
        description="Envíos por jugador para partidos, cuotas, MVP, registros del DT y cumpleaños."
      />

      <NotificationComposer
        users={accounts.map(({ userId, username, name, role }) => ({
          userId,
          username,
          name,
          role,
        }))}
      />

      <section className="grid gap-4 sm:grid-cols-4">
        <MetricCard
          title="Registros"
          value={rows.length}
          detail="Registros guardados"
          icon={<Bell className="size-4" aria-hidden="true" />}
        />
        <MetricCard
          title="Enviadas"
          value={sentCount}
          detail="Push confirmado"
          icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
        />
        <MetricCard
          title="Fallidas"
          value={failedCount}
          detail="Error de entrega"
          icon={<CircleAlert className="size-4" aria-hidden="true" />}
        />
        <MetricCard
          title="Sin dispositivo"
          value={noSubscriptionCount}
          detail="No hay push activo"
          icon={<MessageCircleWarning className="size-4" aria-hidden="true" />}
        />
      </section>

      <Card>
        <CardHeader className="grid gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <CardTitle className="flex items-center gap-2">
              <Filter className="text-primary size-5" aria-hidden="true" />
              Estado de notificaciones
            </CardTitle>
            <div className="grid gap-2 sm:justify-items-end">
              <p className="text-muted-foreground text-sm">
                Mostrando {filteredRows.length} de {rows.length}
              </p>
              <NotificationManualRunPanel
                annualMvpYears={annualMvpYears}
                period={currentPeriod}
                selectedType={selectedType}
              />
            </div>
          </div>
          <div className="grid gap-3">
            <FilterBar
              label="Tipo"
              items={typeFilters.map((item) => ({
                active: item.value === selectedType,
                href: buildFilterHref(item.value, selectedStatus),
                label: item.label,
              }))}
            />
            <FilterBar
              label="Estado"
              items={statusFilters.map((item) => ({
                active: item.value === selectedStatus,
                href: buildFilterHref(selectedType, item.value),
                label: item.label,
              }))}
            />
          </div>
        </CardHeader>
        <CardContent>
          <NotificationAuditList filteredRows={filteredRows} />
        </CardContent>
      </Card>
    </main>
  );
}
