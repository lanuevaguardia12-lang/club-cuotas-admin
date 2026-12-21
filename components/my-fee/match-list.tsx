import { formatShortDate } from "@/lib/player-payment/month-format";

export function MatchList({
  emptyText,
  matches,
  title,
}: {
  emptyText: string;
  matches: Array<{ date: string; rival: string }>;
  title: string;
}) {
  return (
    <details>
      <summary className="text-primary cursor-pointer list-none font-medium">
        {title} ({matches.length})
      </summary>
      <div className="mt-1 grid gap-1">
        {matches.length > 0 ? (
          matches.map((match) => (
            <p key={`${match.date}-${match.rival}`} className="text-muted-foreground">
              {formatShortDate(match.date)} · {match.rival}
            </p>
          ))
        ) : (
          <p className="text-muted-foreground">{emptyText}</p>
        )}
      </div>
    </details>
  );
}
