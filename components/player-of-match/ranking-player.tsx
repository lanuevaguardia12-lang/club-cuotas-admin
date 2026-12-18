import { cn } from "@/lib/utils";
import { PlayerAvatar } from "@/components/player-of-match/player-avatar";

export function RankingPlayer({
  compact = false,
  name,
  photoDataUrl,
}: {
  compact?: boolean;
  name: string;
  photoDataUrl?: string;
}) {
  return (
    <div className={cn("flex min-w-0 items-center", compact ? "gap-2" : "gap-3")}>
      <PlayerAvatar
        className={cn(compact ? "size-8 border-2" : "size-9 border-2")}
        name={name}
        photoDataUrl={photoDataUrl}
      />
      <span className={cn("truncate font-medium", compact && "text-xs sm:text-sm")}>
        {name}
      </span>
    </div>
  );
}
