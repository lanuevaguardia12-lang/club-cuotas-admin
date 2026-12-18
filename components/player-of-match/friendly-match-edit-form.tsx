import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { updatePlayerOfMatchMatch } from "@/app/(dashboard)/player-of-match/actions";
import { Button } from "@/components/ui/button";
import { LoadingModal } from "@/components/ui/loading-modal";
import { SuccessModal } from "@/components/ui/success-modal";
import {
  playerOfMatchEditSchema,
  type PlayerOfMatchEditFormValues,
} from "@/lib/player-of-match/validation";
import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { toDateTimeLocalValue } from "@/lib/player-of-match/format-match";

export function FriendlyMatchEditForm({
  match,
  onSaved,
}: {
  match: PlayerOfMatchMatch;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<PlayerOfMatchEditFormValues>({
    defaultValues: {
      date: toDateTimeLocalValue(match.date),
      matchId: match.id,
      playersText: match.players.join("\n"),
      rival: match.rival,
      sourceType: "friendly",
    },
    resolver: zodResolver(playerOfMatchEditSchema),
  });

  function onSubmit(values: PlayerOfMatchEditFormValues) {
    setMessage("");
    setSuccess(false);

    startTransition(async () => {
      const result = await updatePlayerOfMatchMatch(values);

      setMessage(result.message);
      setSuccess(result.ok);

      if (result.ok) {
        setConfirmationMessage(result.message);
      }
    });
  }

  return (
    <form
      className="club-animate-fade-up border-border bg-background grid gap-3 rounded-md border p-3"
      onSubmit={handleSubmit(onSubmit)}
    >
      <SuccessModal
        message={confirmationMessage}
        onClose={() => {
          setConfirmationMessage("");
          if (success) {
            onSaved();
            router.refresh();
          }
        }}
      />
      <LoadingModal open={isPending} description="Guardando amistoso..." />
      <input type="hidden" {...register("matchId")} />
      <input type="hidden" value="friendly" {...register("sourceType")} />

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Fecha y hora</span>
          <input
            type="datetime-local"
            className="border-input bg-background focus-visible:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus-visible:ring-2"
            {...register("date")}
          />
          {errors.date?.message ? (
            <span className="text-destructive text-xs">{errors.date.message}</span>
          ) : null}
        </label>
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Competencia</span>
          <input
            disabled
            value="Amistoso"
            className="border-input bg-muted text-muted-foreground h-10 rounded-md border px-3 text-sm"
          />
        </label>
      </div>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Rival</span>
        <input
          className="border-input bg-background focus-visible:ring-ring h-10 rounded-md border px-3 text-sm outline-none focus-visible:ring-2"
          placeholder="Nombre del rival"
          {...register("rival")}
        />
        {errors.rival?.message ? (
          <span className="text-destructive text-xs">{errors.rival.message}</span>
        ) : null}
      </label>

      <label className="grid gap-2 text-sm">
        <span className="font-medium">Jugadores que participaron</span>
        <textarea
          className="border-input bg-background focus-visible:ring-ring min-h-32 rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2"
          placeholder="Un jugador por línea"
          {...register("playersText")}
        />
        {errors.playersText?.message ? (
          <span className="text-destructive text-xs">{errors.playersText.message}</span>
        ) : null}
      </label>

      <Button type="submit" disabled={isPending}>
        <Save />
        Guardar amistoso
      </Button>
      {message ? (
        <p
          role={success ? "status" : "alert"}
          className={`text-sm font-medium ${
            success ? "text-primary" : "text-destructive"
          }`}
        >
          {message}
        </p>
      ) : null}
    </form>
  );
}
