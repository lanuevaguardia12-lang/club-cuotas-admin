import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { EmptySection } from "@/components/layout/empty-section";
import { PlayerDirectoryContent } from "@/components/players/player-directory-content";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import { logServerError } from "@/lib/log-server-error";
import { withPlayerPhotos } from "@/lib/players/player-accounts";

export const dynamic = "force-dynamic";

export default async function PlayersPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!hasPermission(user, "players:read")) {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Jugadores"
        description="Tu rol no tiene permisos para administrar la base de jugadores."
      />
    );
  }

  const dataService = getDataService();
  const [data, accounts] = await Promise.all([
    dataService.getPlayersData(),
    dataService.getAccountUsers().catch((error) => {
      logServerError("player.account_photos_failed", error);
      return [];
    }),
  ]);
  const players = withPlayerPhotos(data.players, accounts);

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Plantel"
        title="Jugadores"
        description="Consultá y editá los datos de los jugadores del club."
      />

      <PlayerDirectoryContent
        data={{ ...data, players }}
        canWrite={hasPermission(user, "players:write")}
        canRestoreRoster={hasPermission(user, "maintenance:manage")}
      />
    </main>
  );
}
