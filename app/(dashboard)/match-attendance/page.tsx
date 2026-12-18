import { logServerError } from "@/lib/log-server-error";
import { SectionHeader } from "@/components/layout/section-header";
import { initialMatchAttendance } from "@/lib/match-attendance";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/roles";
import { matchesDatabaseEnabled } from "@/services/database/matches-store";
import { getDataService } from "@/services/data-service";
import { MatchAttendanceEditor } from "@/components/match-attendance/match-attendance-editor";
import { getAttendanceFixtureRival } from "@/lib/match-registration-form";

export const dynamic = "force-dynamic";
export default async function MatchAttendancePage({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string;
    rival?: string;
    sourceType?: string;
    player?: string | string[];
    convoked?: string;
    fixtureId?: string;
  }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!hasPermission(user, "matches:manage"))
    return <p>Tu rol no puede registrar asistencias.</p>;
  if (!matchesDatabaseEnabled())
    return <p>El registro interno de asistencias todavía no está activado.</p>;
  const params = await searchParams;
  const data = await getDataService().getMatchAttendanceData();
  const recorded = initialMatchAttendance(params, data);
  let initial = recorded;
  if (!recorded.id) {
    const rival = params.fixtureId
      ? await getAttendanceFixtureRival(params.fixtureId, params.date).catch((error) => {
          logServerError("fixture.match_lookup_failed", error);
          return null;
        })
      : null;
    if (recorded.rival !== (rival ?? ""))
      initial = initialMatchAttendance({ ...params, rival: rival ?? "" }, data);
  }

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow={
          <Link className="hover:underline" href="/fixture">
            Volver al fixture
          </Link>
        }
        title="Partidos y asistencias"
        description="Confirmá la localía y marcá qué jugadores entraron a la cancha."
      />
      {!initial.rival ? (
        <p role="status" className="text-muted-foreground text-sm">
          Elegí el partido desde el fixture para cargar su rival. También podés editar la
          asistencia de un partido ya registrado.
        </p>
      ) : null}
      <MatchAttendanceEditor
        key={`${initial.date}:${initial.rival}:${initial.sourceType}`}
        matches={data.matches}
        players={data.players.map(({ id, name, status }) => ({ id, name, status }))}
        initial={initial}
      />
    </main>
  );
}
