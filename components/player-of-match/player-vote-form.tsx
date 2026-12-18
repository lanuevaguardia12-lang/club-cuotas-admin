import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Sparkles, Trophy } from "lucide-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { LoadingModal } from "@/components/ui/loading-modal";
import { cn } from "@/lib/utils";
import {
  playerOfMatchVoteSchema,
  type PlayerOfMatchVoteFormValues,
} from "@/lib/player-of-match/validation";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { VoteResult } from "@/components/player-of-match/vote-result";
import { VoteSelect } from "@/components/player-of-match/vote-select";

export function PlayerVoteForm({
  match,
  players,
  voteMode,
}: {
  match: PlayerOfMatchMatch;
  players: string[];
  voteMode: "coach" | "fan" | "player";
}) {
  const [isPending, setPending] = useState(false);
  const submitting = useRef(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const {
    formState: { errors },
    handleSubmit,
    register,
    watch,
  } = useForm<PlayerOfMatchVoteFormValues>({
    defaultValues: {
      firstVotePlayerName: "",
      matchId: match.id,
      secondVotePlayerName: "",
    },
    resolver: zodResolver(playerOfMatchVoteSchema),
  });
  const firstVote = watch("firstVotePlayerName");
  const secondVote = watch("secondVotePlayerName");

  async function onSubmit(values: PlayerOfMatchVoteFormValues) {
    if (submitting.current || success) return;
    submitting.current = true;
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/player-of-match/vote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = (await response.json()) as { ok: boolean; message: string };
      if (!response.ok && result.ok) throw new Error("Respuesta inválida");
      setMessage(result.message);
      setSuccess(result.ok);
    } catch {
      setMessage(
        "No se pudo confirmar el voto. Volvé a abrir la votación para verificar si quedó registrado antes de reintentar.",
      );
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  if (success) {
    return (
      <div
        role="status"
        className="border-primary/30 bg-primary/5 grid gap-3 rounded-md border p-4"
      >
        <p className="text-primary flex items-center gap-2 font-semibold">
          <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
          Voto registrado correctamente
        </p>
        <p className="text-muted-foreground text-sm">
          Gracias por participar. Tus elecciones quedaron guardadas.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <VoteResult label="Primer voto" value={firstVote} />
          <VoteResult label="Segundo voto" value={secondVote} />
        </div>
      </div>
    );
  }

  return (
    <form
      className={cn("relative grid gap-4", success ? "club-vote-success" : undefined)}
      onSubmit={handleSubmit(onSubmit)}
    >
      <LoadingModal open={isPending} description="Guardando voto..." />
      <fieldset disabled={isPending} className="contents">
        <input type="hidden" {...register("matchId")} />
        <div className="border-border bg-primary/5 text-primary rounded-md border p-3 text-sm">
          <p className="font-semibold">Cómo suma tu voto</p>
          <p className="mt-1 text-xs leading-relaxed">
            {voteMode === "fan"
              ? "Como fan, cada voto suma 1 punto. Elegí dos jugadores que hayan participado en el partido."
              : voteMode === "coach"
                ? "Como DT, tu primer voto vale 4 puntos y tu segundo voto vale 2 puntos. Elegí dos jugadores que hayan participado en el partido."
                : "Tu primer voto vale 2 puntos. Tu segundo voto vale 1 punto. Elegí dos compañeros del partido; tu propio nombre no participa de tus opciones."}
          </p>
        </div>
        <VoteSelect
          disabledOption={secondVote}
          error={errors.firstVotePlayerName?.message}
          label="Primer voto"
          players={players}
          registration={register("firstVotePlayerName")}
          selected={Boolean(firstVote)}
        />
        <VoteSelect
          disabledOption={firstVote}
          error={errors.secondVotePlayerName?.message}
          label="Segundo voto"
          players={players}
          registration={register("secondVotePlayerName")}
          selected={Boolean(secondVote)}
        />
        <Button
          type="submit"
          disabled={isPending}
          className={success ? "club-animate-select-pop" : undefined}
        >
          <Trophy />
          Votar MVP
        </Button>
      </fieldset>
      {message ? (
        <p
          role="alert"
          className={`club-animate-fade-up flex items-center gap-2 text-sm font-medium ${
            success ? "text-primary" : "text-destructive"
          }`}
        >
          {success ? <Sparkles className="size-4" aria-hidden="true" /> : null}
          {message}
        </p>
      ) : null}
    </form>
  );
}
