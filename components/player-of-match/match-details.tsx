import { useState } from "react";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import { formatDate } from "@/lib/player-of-match/format-match";
import { FriendlyMatchEditForm } from "./friendly-match-edit-form";
import { VoteResult } from "./vote-result";
import { Button } from "@/components/ui/button";

export function MatchDetails({
  match,
  canManage,
}: {
  match: PlayerOfMatchMatch;
  canManage: boolean;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="grid gap-3 text-sm">
      <p className="text-muted-foreground text-xs">
        {formatDate(match.date)} · {match.sourceLabel} · {match.resultLabel}
      </p>
      <p className="text-muted-foreground text-xs">
        {match.players.length} jugadores · {match.totalVoters} votantes ·{" "}
        {match.totalVotes} puntos
      </p>
      {match.userVote && (
        <div className="grid gap-2 sm:grid-cols-2">
          <VoteResult label="Primer voto" value={match.userVote.firstVotePlayerName} />
          <VoteResult label="Segundo voto" value={match.userVote.secondVotePlayerName} />
        </div>
      )}
      {canManage && match.canEdit && (
        <>
          <Button
            variant="outline"
            size="sm"
            type="button"
            aria-expanded={editing}
            onClick={() => setEditing(!editing)}
          >
            {editing ? "Cerrar edición" : "Editar amistoso"}
          </Button>
          {editing && (
            <FriendlyMatchEditForm match={match} onSaved={() => setEditing(false)} />
          )}
        </>
      )}
    </div>
  );
}
