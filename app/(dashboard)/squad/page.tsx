import { SectionHeader } from "@/components/layout/section-header";
import { redirect } from "next/navigation";

import { EmptySection } from "@/components/layout/empty-section";
import { Card, CardContent } from "@/components/ui/card";
import { hasPermission } from "@/lib/auth/roles";
import { getCurrentUser } from "@/lib/auth/session";
import { getDataService } from "@/services/data-service";
import type { AccountUser } from "@/types/account";
import type { PlayerDirectoryItem } from "@/types/players";

export const dynamic = "force-dynamic";

export default async function SquadPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!hasPermission(user, "squad:read")) {
    return (
      <EmptySection
        eyebrow="Acceso restringido"
        title="Plantel"
        description="Tu rol no tiene permisos para ver el plantel."
      />
    );
  }

  const dataService = getDataService();
  const [data, accounts] = await Promise.all([
    dataService.getPlayersData(),
    dataService.getAccountUsers().catch(() => []),
  ]);
  const photosByPlayerKey = buildPlayerPhotoMap(accounts);
  const players = [...data.players].sort((left, right) => {
    if (left.status !== right.status) {
      return left.status === "active" ? -1 : 1;
    }

    return left.name.localeCompare(right.name, "es");
  });
  const activePlayers = players.filter((player) => player.status === "active");

  return (
    <main className="grid min-w-0 gap-6">
      <SectionHeader
        eyebrow="La Nueva Guardia"
        title="Plantel"
        description="Conocé a los jugadores y sus posiciones."
      />

      {data.source.status === "error" ? (
        <section className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-4 text-sm">
          {data.source.message}
        </section>
      ) : null}

      {activePlayers.length > 0 ? (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {activePlayers.map((player) => (
            <PlayerCard
              key={player.id}
              player={player}
              photoUrl={getPlayerPhotoUrl(player, photosByPlayerKey)}
            />
          ))}
        </section>
      ) : (
        <Card className="border-dashed">
          <CardContent className="p-6">
            <div className="grid min-h-40 place-items-center text-center">
              <div>
                <h2 className="font-semibold">{data.emptyState.title}</h2>
                <p className="text-muted-foreground mt-2 text-sm">
                  {data.emptyState.description}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </main>
  );
}

function PlayerCard({
  photoUrl,
  player,
}: {
  photoUrl?: string;
  player: PlayerDirectoryItem;
}) {
  const positions = [player.position, player.secondPosition].filter(Boolean);

  return (
    <Card className="club-player-tile">
      <div className="relative grid h-32 place-items-center sm:h-44">
        {player.jerseyNumber && (
          <span className="absolute top-3 left-3 text-[1.75rem] text-[var(--club-gold)]">
            <span className="sr-only">Dorsal </span>
            {player.jerseyNumber}
          </span>
        )}
        {photoUrl ? (
          <div
            className="size-full bg-cover bg-top"
            aria-hidden="true"
            style={{ backgroundImage: `url("${photoUrl}")` }}
          />
        ) : (
          <span aria-hidden="true" className="text-6xl text-white/65 sm:text-7xl">
            {getInitials(player.name)}
          </span>
        )}
      </div>
      <div className="relative -mt-8 flex flex-1 flex-col justify-end bg-gradient-to-t from-[var(--club-navy)] from-65% px-2 pt-7 pb-4">
        <h2 className="text-xl uppercase sm:text-2xl">{player.name}</h2>
        <p className="mt-1.5 text-xs leading-snug font-medium text-sky-200">
          {positions.join(" · ") || "Sin posición"}
        </p>
      </div>
    </Card>
  );
}

function getInitials(name: string) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return initials || "LNG";
}

function buildPlayerPhotoMap(accounts: AccountUser[]) {
  const photos = new Map<string, string>();

  for (const account of accounts) {
    if (!account.profilePhotoDataUrl) {
      continue;
    }

    const candidates = [
      account.playerId,
      account.userId,
      account.username,
      account.name,
      createPlayerSlug(account.name),
      createPlayerSlug(account.userId),
      createPlayerSlug(account.username),
    ];

    for (const candidate of candidates) {
      for (const key of buildPlayerPhotoKeys(candidate)) {
        if (!photos.has(key)) {
          photos.set(key, account.profilePhotoDataUrl);
        }
      }
    }
  }

  return photos;
}

function getPlayerPhotoUrl(
  player: PlayerDirectoryItem,
  photosByPlayerKey: Map<string, string>,
) {
  if (player.profilePhotoDataUrl) {
    return player.profilePhotoDataUrl;
  }

  const candidates = [player.id, player.name, createPlayerSlug(player.name)];

  for (const candidate of candidates) {
    for (const key of buildPlayerPhotoKeys(candidate)) {
      const photoUrl = photosByPlayerKey.get(key);

      if (photoUrl) {
        return photoUrl;
      }
    }
  }

  return undefined;
}

function buildPlayerPhotoKeys(value?: string) {
  if (!value) {
    return [];
  }

  const normalized = normalizePlayerPhotoKey(value);
  const spaced = normalizePlayerPhotoKey(value.replace(/[-_]+/g, " "));

  return Array.from(new Set([normalized, spaced].filter(Boolean)));
}

function createPlayerSlug(value?: string) {
  return normalizePlayerPhotoKey(value ?? "").replace(/\s+/g, "-");
}

function normalizePlayerPhotoKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
