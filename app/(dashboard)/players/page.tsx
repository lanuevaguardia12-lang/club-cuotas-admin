import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { EmptySection } from "@/components/layout/empty-section";
import { PlayerDirectoryContent } from "@/components/players/player-directory-content";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import type { AccountUser } from "@/types/account";
import type { PlayerDirectoryItem } from "@/types/players";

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
    dataService.getAccountUsers().catch(() => []),
  ]);
  const playerProfilePhotos = buildPlayerProfilePhotos(data.players, accounts);

  return (
    <main className="grid gap-6">
      <SectionHeader
        eyebrow="Plantel"
        title="Jugadores"
        description="Consultá y editá los datos de los jugadores del club."
      />

      <PlayerDirectoryContent
        data={data}
        playerProfilePhotos={playerProfilePhotos}
        canWrite={hasPermission(user, "players:write")}
        canRestoreRoster={hasPermission(user, "maintenance:manage")}
      />
    </main>
  );
}

function buildPlayerProfilePhotos(
  players: PlayerDirectoryItem[],
  accounts: AccountUser[],
) {
  return Object.fromEntries(
    players.flatMap((player) => {
      const photo = getPlayerPhotoUrl(player, accounts);

      return photo ? [[player.id, photo]] : [];
    }),
  );
}

function getPlayerPhotoUrl(player: PlayerDirectoryItem, accounts: AccountUser[]) {
  if (player.profilePhotoDataUrl) {
    return player.profilePhotoDataUrl;
  }

  const playerKeys = buildLookupKeys(player.id, player.name);
  const account = accounts.find((candidate) => {
    if (candidate.role !== "player" || !candidate.profilePhotoDataUrl) {
      return false;
    }

    const accountKeys = buildLookupKeys(
      candidate.playerId,
      candidate.userId,
      candidate.username,
      candidate.name,
    );

    return [...playerKeys].some((key) => accountKeys.has(key));
  });

  return account?.profilePhotoDataUrl ?? "";
}

function buildLookupKeys(...values: Array<string | undefined>) {
  return new Set(
    values
      .flatMap((value) => {
        if (!value) {
          return [];
        }

        return [value, value.replace(/[-_]+/g, " ")];
      })
      .map(normalizeLookup)
      .filter(Boolean),
  );
}

function normalizeLookup(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
