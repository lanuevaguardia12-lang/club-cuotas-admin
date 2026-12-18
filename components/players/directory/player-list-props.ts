import type { PlayerDirectoryItem } from "@/types/players";

export interface PlayerListProps {
  canWrite: boolean;
  deletingId: string;
  onDelete: (player: PlayerDirectoryItem) => void;
  onEdit: (player: PlayerDirectoryItem) => void;
  players: PlayerDirectoryItem[];
}
