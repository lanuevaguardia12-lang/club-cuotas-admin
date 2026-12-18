import type { PlayerDirectoryItem } from "@/types/players";
import { Card, CardContent } from "@/components/ui/card";
import { Phone, Mail, type LucideIcon } from "lucide-react";
import { PlayerProfileLink } from "./player-profile-link";
import { PlayerActions } from "./player-actions";
import type { PlayerListProps } from "./player-list-props";

export function PlayersMobileList({
  canWrite,
  deletingId,
  onDelete,
  onEdit,
  players,
}: PlayerListProps) {
  return (
    <div className="grid gap-3 md:hidden">
      {players.length > 0 ? (
        players.map((player) => (
          <Card key={player.id}>
            <CardContent className="grid gap-4 p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">
                    <PlayerProfileLink player={player} />
                  </h3>
                  <p className="text-muted-foreground mt-1 text-sm">{player.category}</p>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {[
                      player.jerseyNumber ? `#${player.jerseyNumber}` : "",
                      formatPlayerPositions(player),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>

              <div className="grid gap-2 text-sm">
                <ContactLine icon={Phone} value={player.phone || "-"} />
                <ContactLine icon={Mail} value={player.email || "-"} />
              </div>

              {player.notes ? (
                <p className="text-muted-foreground text-sm">{player.notes}</p>
              ) : null}

              <PlayerActions
                canWrite={canWrite}
                deletingId={deletingId}
                onDelete={onDelete}
                onEdit={onEdit}
                player={player}
              />
            </CardContent>
          </Card>
        ))
      ) : (
        <Card>
          <CardContent className="text-muted-foreground p-5 text-center text-sm">
            No hay jugadores para mostrar.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ContactLine({ icon: Icon, value }: { icon: LucideIcon; value: string }) {
  return (
    <p className="text-muted-foreground inline-flex min-w-0 items-center gap-2">
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      <span className="truncate">{value}</span>
    </p>
  );
}

function formatPlayerPositions(player: PlayerDirectoryItem) {
  const positions = [player.position, player.secondPosition].filter(Boolean);

  return positions.length > 0 ? positions.join(" / ") : "Sin posición";
}
