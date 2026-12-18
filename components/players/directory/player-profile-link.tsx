import type { PlayerDirectoryItem } from "@/types/players";
import { NavigationLink } from "@/components/ui/navigation-link";

export function PlayerProfileLink({ player }: { player: PlayerDirectoryItem }) {
  return (
    <NavigationLink
      href={`/players/${encodeURIComponent(player.id)}`}
      loadingMessage="Cargando ficha del jugador..."
      prefetch={false}
      className="text-primary underline-offset-4 hover:underline"
    >
      {player.name}
    </NavigationLink>
  );
}
