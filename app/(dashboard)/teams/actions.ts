"use server";

import { revalidatePath } from "next/cache";
import { logServerError } from "@/lib/log-server-error";

import { userToAuditActor } from "@/lib/audit";
import { assertPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { teamProfileSchema } from "@/lib/teams/team-schema";
import { getDataService } from "@/services/data-service";

export async function saveTeamProfile(input: unknown) {
  const user = await getCurrentUser();
  assertPermission(user, "teams:manage");

  const parsed = teamProfileSchema.parse(input);
  const dataService = getDataService();

  await dataService.upsertTeamProfile(parsed);

  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityId: parsed.id || parsed.name,
        entityType: "team",
        metadata: {
          name: parsed.name,
          shortName: parsed.shortName,
        },
        summary: parsed.id ? "Equipo actualizado." : "Equipo creado.",
      })
      .catch((error) => logServerError("team.audit_failed", error));
  }

  revalidatePath("/teams");
  revalidatePath("/fixture");
  revalidatePath("/");

  return { ok: true };
}
