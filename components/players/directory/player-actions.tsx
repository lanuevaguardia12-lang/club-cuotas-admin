import { Button } from "@/components/ui/button";
import type { PlayerDirectoryItem } from "@/types/players";
import { Pencil, Trash2 } from "lucide-react";
import type { PlayerListProps } from "./player-list-props";

export function PlayerActions({
  canWrite,
  deletingId,
  onDelete,
  onEdit,
  player,
}: Omit<PlayerListProps, "players"> & { player: PlayerDirectoryItem }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={!canWrite}
        onClick={() => onEdit(player)}
      >
        <Pencil />
        Editar
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!canWrite || deletingId === player.id}
        onClick={() => onDelete(player)}
      >
        <Trash2 />
        Eliminar
      </Button>
    </div>
  );
}
