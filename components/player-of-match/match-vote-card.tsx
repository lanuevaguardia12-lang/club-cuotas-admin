import { VoteResult } from "@/components/player-of-match/vote-result";
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  Lock,
  Pencil,
  Timer,
  Trophy,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import {
  CompetitionBadge,
  getCompetitionCardClass,
} from "@/components/fixture/competition-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { type TeamProfile } from "@/types/teams";
import { FriendlyMatchEditForm } from "@/components/player-of-match/friendly-match-edit-form";
import { ResultsPodium } from "@/components/player-of-match/results-podium";
import { PlayerVoteForm } from "@/components/player-of-match/player-vote-form";
import { formatDate, formatDateTime } from "@/lib/player-of-match/format-match";
import { getVoteablePlayers } from "@/lib/player-of-match/eligible-players";

export function MatchVoteCard({
  canManage,
  canVote: canUserVote,
  currentPlayerName,
  match,
  teamProfiles,
  voteMode,
}: {
  canManage: boolean;
  canVote: boolean;
  currentPlayerName?: string;
  match: PlayerOfMatchMatch;
  teamProfiles: TeamProfile[];
  voteMode: "coach" | "fan" | "player";
}) {
  const [showResults, setShowResults] = useState(false);
  const [showEditor, setShowEditor] = useState(false);
  const alreadyVoted = Boolean(match.userVote);
  const votingClosed = match.votingStatus === "closed";
  const votingScheduled = match.votingStatus === "scheduled";
  const hasEnoughPlayers = match.players.length >= 2;
  const voteablePlayers = getVoteablePlayers(match.players, currentPlayerName);
  const hasEnoughVoteablePlayers = voteablePlayers.length >= 2;
  const canVote =
    canUserVote &&
    hasEnoughVoteablePlayers &&
    !alreadyVoted &&
    match.votingStatus === "open";
  const statusConfig = {
    closed: {
      icon: Lock,
      label: "Cerrada",
      variant: "secondary" as const,
    },
    open: {
      icon: Timer,
      label: "Abierta",
      variant: "success" as const,
    },
    scheduled: {
      icon: CalendarDays,
      label: hasEnoughPlayers ? "Próxima" : "Sin jugadores",
      variant: "warning" as const,
    },
  }[match.votingStatus];
  const StatusIcon = statusConfig.icon;

  return (
    <Card
      className={cn(
        "club-animate-fade-up overflow-hidden",
        getCompetitionCardClass(match.sourceType),
      )}
    >
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="text-primary size-5" />
              {match.title}
            </CardTitle>
            <p className="text-muted-foreground mt-2 flex items-center gap-2 text-sm">
              <CalendarDays className="size-4" />
              {formatDate(match.date)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <CompetitionBadge
                kind={match.sourceType}
                competitionName={match.sourceLabel}
              />
              {match.sourceType !== "friendly" ? (
                <Badge variant="outline">{match.resultLabel}</Badge>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant={statusConfig.variant} className="w-fit gap-1.5">
              <StatusIcon className="size-3.5" />
              {statusConfig.label}
            </Badge>
            {alreadyVoted ? (
              <Badge variant="success" className="w-fit gap-1.5">
                <CheckCircle2 className="size-3.5" />
                Votado
              </Badge>
            ) : null}
          </div>
        </div>
      </CardHeader>
      <CardContent className="grid gap-4">
        {canManage && match.canEdit ? (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowEditor((current) => !current)}
            >
              <Pencil />
              {showEditor ? "Cerrar edición" : "Editar amistoso"}
            </Button>
          </div>
        ) : null}

        {canManage && match.canEdit && showEditor ? (
          <FriendlyMatchEditForm match={match} onSaved={() => setShowEditor(false)} />
        ) : null}

        <div className="border-border bg-muted/30 grid gap-2 rounded-md border p-3 text-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
          <div className="flex min-w-0 items-center gap-2">
            <UsersRound className="text-muted-foreground size-4" />
            <span>{match.players.length} jugadores disponibles para votar</span>
          </div>
          <div className="text-muted-foreground flex items-center gap-2 text-xs">
            <Timer className="size-3.5" />
            <span>
              {!hasEnoughPlayers
                ? "Esperando jugadores"
                : votingScheduled
                  ? `Abre ${formatDateTime(match.votingStartsAt)}`
                  : `Hasta ${formatDateTime(match.votingEndsAt)}`}{" "}
              · {match.totalVoters} votantes
            </span>
          </div>
        </div>

        {match.userVote ? (
          <div className="grid gap-3">
            <p role="status" className="text-primary font-semibold">
              Voto registrado correctamente
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <VoteResult
                label="Primer voto"
                value={match.userVote.firstVotePlayerName}
              />
              <VoteResult
                label="Segundo voto"
                value={match.userVote.secondVotePlayerName}
              />
            </div>
          </div>
        ) : canVote ? (
          <PlayerVoteForm match={match} players={voteablePlayers} voteMode={voteMode} />
        ) : votingScheduled ? (
          <p className="text-muted-foreground text-sm">
            La votación se habilita automáticamente cuando el partido tiene jugadores
            cargados.
          </p>
        ) : votingClosed ? (
          <p className="text-muted-foreground text-sm">
            La votación de este partido ya cerró. Podés ver cómo quedó el podio.
          </p>
        ) : !canUserVote ? (
          <p className="text-muted-foreground text-sm">
            La votación está disponible solo para usuarios habilitados.
          </p>
        ) : !hasEnoughVoteablePlayers ? (
          <p className="text-muted-foreground text-sm">
            Necesitás tener al menos dos compañeros disponibles para votar.
          </p>
        ) : (
          <p className="text-muted-foreground text-sm">
            Este partido necesita al menos dos jugadores cargados para habilitar la
            votación.
          </p>
        )}

        <div className="border-border flex flex-col gap-3 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowResults((current) => !current)}
            className={showResults ? "club-animate-select-pop" : undefined}
          >
            <Eye />
            {showResults ? "Ocultar resultados" : "Ver resultados"}
          </Button>
          {showResults ? (
            <ResultsPodium match={match} teamProfiles={teamProfiles} />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
