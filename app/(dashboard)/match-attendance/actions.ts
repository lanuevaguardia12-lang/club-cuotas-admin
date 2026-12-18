"use server";
import { revalidatePath } from "next/cache";

import { logServerError } from "@/lib/log-server-error";
import { userToAuditActor } from "@/lib/audit";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { matchAttendanceSchema } from "@/lib/match-attendance";
import { sendOpenPlayerOfMatchNotifications } from "@/lib/player-of-match-notifications";
import { getDataService } from "@/services/data-service";

export async function saveMatchAttendance(input: unknown) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user, "matches:manage")) return { error: "No autorizado." };
  const parsed = matchAttendanceSchema.safeParse(input);
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  if (!parsed.data.id && !parsed.data.fixtureId)
    return { error: "Abrí el partido desde el fixture para cargar su asistencia." };
  let id: string;
  try {
    id = await getDataService().upsertMatchAttendance(parsed.data);
  } catch (error) {
    logServerError("match.save_failed", error);
    return {
      error:
        "No se pudo guardar. Verificá los jugadores y que el partido no esté cargado con otra ficha.",
    };
  }
  try {
    // Persist the lineup first. The MVP flow reads its matches from PostgreSQL,
    // so notification delivery must start only after the save has committed.
    await sendOpenPlayerOfMatchNotifications({
      actor: userToAuditActor(user),
      trigger: "match-registration",
    });
  } catch (error) {
    logServerError("match.notification_failed", error);
  }
  try {
    for (const path of [
      "/match-attendance",
      "/fixture",
      "/",
      "/account",
      "/mi-cuota",
      "/fee-calculator",
      "/coach-records",
      "/player-of-match",
    ])
      revalidatePath(path);
    return { ok: true, id };
  } catch (error) {
    logServerError("match.revalidation_failed", error);
    return {
      ok: true,
      id,
      warning:
        "La asistencia se guardó. Recargá la página para actualizar las otras vistas.",
    };
  }
}
