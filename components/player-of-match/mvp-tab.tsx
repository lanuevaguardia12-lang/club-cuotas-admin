import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { type TeamProfile } from "@/types/teams";
import { MatchVoteCard } from "@/components/player-of-match/match-vote-card";

export function MvpTab({
  canManage,
  canVote,
  currentPlayerName,
  currentMatches,
  historyMatches,
  teamProfiles,
  voteMode,
}: {
  canManage: boolean;
  canVote: boolean;
  currentPlayerName?: string;
  currentMatches: PlayerOfMatchMatch[];
  historyMatches: PlayerOfMatchMatch[];
  teamProfiles: TeamProfile[];
  voteMode: "coach" | "fan" | "player";
}) {
  return (
    <section className="grid gap-6">
      <div className="grid gap-4">
        <div>
          <p className="text-muted-foreground text-sm font-medium">MVP pendiente</p>
          <h2 className="mt-1 text-xl font-semibold tracking-normal">
            Partidos para votar
          </h2>
        </div>
        {currentMatches.length > 0 ? (
          <div className="grid gap-4 xl:grid-cols-2">
            {currentMatches.map((match) => (
              <MatchVoteCard
                canManage={canManage}
                canVote={canVote}
                currentPlayerName={currentPlayerName}
                key={match.id}
                match={match}
                teamProfiles={teamProfiles}
                voteMode={voteMode}
              />
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="text-muted-foreground p-5 text-sm">
              No hay votaciones disponibles ahora. Cuando se carguen jugadores de un
              partido ya disputado, va a aparecer acá.
            </CardContent>
          </Card>
        )}
      </div>

      <details className="group border-border bg-card rounded-md border">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
          <div>
            <p className="text-sm font-medium">Historial y resultados</p>
            <p className="text-muted-foreground mt-1 text-xs">
              Tus votaciones anteriores y podios de partidos cerrados.
            </p>
          </div>
          <Badge variant="secondary">{historyMatches.length}</Badge>
        </summary>
        <div className="border-border grid gap-4 border-t p-4">
          {historyMatches.length > 0 ? (
            <div className="grid gap-4 xl:grid-cols-2">
              {historyMatches.map((match) => (
                <MatchVoteCard
                  canManage={canManage}
                  canVote={canVote}
                  currentPlayerName={currentPlayerName}
                  key={match.id}
                  match={match}
                  teamProfiles={teamProfiles}
                  voteMode={voteMode}
                />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-sm">
              Todavía no hay historial para mostrar.
            </p>
          )}
        </div>
      </details>
    </section>
  );
}
