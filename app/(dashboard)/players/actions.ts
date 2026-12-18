"use server";

import { revalidatePath } from "next/cache";
import { playerSchema } from "@/lib/players/player-schema";
import { syncPlayerAccountPhoto } from "@/lib/players/sync-player-account-photo";
import { logServerError } from "@/lib/log-server-error";
import { userToAuditActor } from "@/lib/audit";
import { assertPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { LNG_DEFAULT_ROSTER } from "@/lib/default-roster";
import { getDataService } from "@/services/data-service";

export async function savePlayer(input: unknown) {
  const user = await getCurrentUser();
  assertPermission(user, "players:write");

  const parsed = playerSchema.parse(input);
  const dataService = getDataService();

  await dataService.upsertPlayer({
    ...parsed,
    email: parsed.email || undefined,
  });
  await syncPlayerAccountPhoto(
    dataService,
    parsed.id,
    parsed.name,
    parsed.profilePhotoDataUrl,
  );

  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "player",
        entityId: parsed.id || parsed.name,
        summary: parsed.id ? "Jugador actualizado." : "Jugador creado.",
        metadata: {
          name: parsed.name,
        },
      })
      .catch((error) => logServerError("player.audit_failed", error));
  }

  revalidatePath("/players");
  revalidatePath("/players/[playerId]", "page");
  revalidatePath("/account");
  revalidatePath("/squad");
  revalidatePath("/player-of-match");
  revalidatePath("/");
  revalidatePath("/fee-calculator");

  return { ok: true };
}

export async function deletePlayer(playerId: string) {
  const user = await getCurrentUser();
  assertPermission(user, "players:write");

  const dataService = getDataService();

  await dataService.deletePlayer(playerId);

  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "player",
        entityId: playerId,
        summary: "Jugador eliminado del padrón.",
        metadata: {
          playerId,
        },
      })
      .catch((error) => logServerError("player.audit_failed", error));
  }

  revalidatePath("/players");
  revalidatePath("/");
  revalidatePath("/fee-calculator");

  return { ok: true };
}

export async function restoreDefaultRoster() {
  const user = await getCurrentUser();
  assertPermission(user, "maintenance:manage");

  const dataService = getDataService();

  await dataService.replacePlayers(LNG_DEFAULT_ROSTER);

  if (user) {
    await dataService
      .recordAuditEvent({
        actor: userToAuditActor(user),
        action: "api.request",
        entityType: "player",
        entityId: "lng-default-roster",
        summary: "Plantel base restaurado desde ABM.",
        metadata: {
          players: LNG_DEFAULT_ROSTER.length,
        },
      })
      .catch((error) => logServerError("player.audit_failed", error));
  }

  revalidatePath("/players");
  revalidatePath("/");
  revalidatePath("/fee-calculator");
  revalidatePath("/cash-flow");

  return { ok: true, players: LNG_DEFAULT_ROSTER.length };
}
