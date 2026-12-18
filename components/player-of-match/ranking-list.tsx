import { RankingPlayer } from "@/components/player-of-match/ranking-player";

export function RankingList({
  emptyText,
  rows,
}: {
  emptyText: string;
  rows: Array<{
    detail: string;
    key: string;
    name: string;
    photoDataUrl?: string;
    rank: number;
    value: string;
  }>;
}) {
  if (rows.length === 0) {
    return <p className="text-muted-foreground p-4 text-sm">{emptyText}</p>;
  }

  return (
    <div className="divide-border divide-y">
      {rows.map((row) => (
        <div
          key={row.key}
          className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3"
        >
          <span className="text-muted-foreground w-8 text-sm font-semibold">
            #{row.rank}
          </span>
          <RankingPlayer name={row.name} photoDataUrl={row.photoDataUrl} />
          <div className="text-right">
            <p className="font-semibold">{row.value}</p>
            <p className="text-muted-foreground text-xs">{row.detail}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
