import { Crown } from "lucide-react";
import { type CSSProperties } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type PlayerHistoricalStreakRankingRow } from "@/types/player-of-match";
import { PlayerAvatar } from "@/components/player-of-match/player-avatar";

export function HistoricalStreakPodium({
  rows,
}: {
  rows: PlayerHistoricalStreakRankingRow[];
}) {
  if (rows.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Crown className="text-primary size-5" />
          Récords históricos
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2">
          {rows.map((row, index) => (
            <div
              key={row.playerId}
              style={{ "--club-list-delay": `${index * 65}ms` } as CSSProperties}
              className={cn(
                "club-animate-list-in bg-muted/50 grid min-w-0 gap-2 rounded-md border p-2 text-center",
                row.rank === 1 && "border-[#f4ce0f] bg-[#f4ce0f]/15",
              )}
            >
              <span className="text-muted-foreground text-xs font-bold">#{row.rank}</span>
              <PlayerAvatar
                className="mx-auto size-11 border-2 sm:size-14"
                name={row.playerName}
                photoDataUrl={row.photoDataUrl}
              />
              <p className="line-clamp-2 min-h-8 text-xs leading-tight font-semibold">
                {row.playerName}
              </p>
              <p className="text-primary text-lg font-bold">{row.bestStreak}</p>
              <p className="text-muted-foreground text-[0.68rem] leading-tight">
                rachas consecutivas
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
