import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { CoachRecordsContent } from "@/components/coach-records/coach-records-content";
import { EmptySection } from "@/components/layout/empty-section";
import { LOGIN_PATH } from "@/lib/auth/constants";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";

export const dynamic = "force-dynamic";

interface CoachRecordsPageProps {
  searchParams: Promise<{
    period?: string;
  }>;
}

export default async function CoachRecordsPage({ searchParams }: CoachRecordsPageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect(LOGIN_PATH);
  }

  if (!hasPermission(user, "coach-records:manage")) {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Registros DT"
        description="Tu rol no tiene permisos para ver el desglose del director técnico."
      />
    );
  }

  const params = await searchParams;
  const period = /^\d{4}-\d{2}$/.test(params.period ?? "") ? params.period : undefined;
  const data = await getDataService().getCoachRecordsData(period);

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Administración"
        title="Registros DT"
        status={data.source.status}
        description="Detalle mensual de partidos, horas y costo del director técnico."
      />

      <CoachRecordsContent data={data} />
    </main>
  );
}
