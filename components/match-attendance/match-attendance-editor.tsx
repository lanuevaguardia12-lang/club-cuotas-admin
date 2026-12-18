"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveMatchAttendance } from "@/app/(dashboard)/match-attendance/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SuccessModal } from "@/components/ui/success-modal";
import type { AttendanceMatch } from "@/types/match-attendance";
import {
  attendanceVenue,
  type MatchAttendanceDraft,
  type MatchAttendanceInitial,
} from "@/lib/match-attendance";
import type { PlayerDirectoryItem } from "@/types/players";

type Player = Pick<PlayerDirectoryItem, "id" | "name" | "status">;
import { MatchDetails } from "./match-details";
import { AttendancePlayers } from "./attendance-players";
import { RegisteredMatches } from "./registered-matches";

const noCallUp: string[] = [];
export function MatchAttendanceEditor({
  matches,
  players,
  initial,
}: {
  matches: AttendanceMatch[];
  players: Player[];
  initial: MatchAttendanceInitial;
}) {
  const router = useRouter();
  const { convokedPlayerIds, unresolvedConvokedNames, ...initialDraft } = initial;
  const empty: MatchAttendanceDraft = initialDraft;
  const [draft, setDraft] = useState(empty);
  const [message, setMessage] = useState("");
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();
  const calledPlayerIds =
    draft.fixtureId === initial.fixtureId ? convokedPlayerIds : noCallUp;
  function edit(match: AttendanceMatch) {
    setDraft({
      fixtureId: match.fixtureId,
      id: match.id,
      date: match.date,
      rival: match.rival,
      sourceType: match.sourceType ?? "",
      venue: attendanceVenue(match.venue),
      coachAttended: match.coachAttended,
      playerIds:
        match.participantPlayerIds ??
        players.filter((p) => match.players.includes(p.name)).map((p) => p.id),
    });
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    setConfirmationMessage("");
    setSuccess(false);
    startTransition(async () => {
      try {
        const result = await saveMatchAttendance(draft);
        if (result.error) {
          setMessage(result.error);
          return;
        }
        const savedMessage = result.warning ?? "Partido y asistencias guardados.";
        setMessage(savedMessage);
        setConfirmationMessage(savedMessage);
        setSuccess(true);
        if (result.id) setDraft((previous) => ({ ...previous, id: result.id }));
        router.refresh();
      } catch {
        setMessage(
          "No pudimos confirmar el guardado. Revisá los partidos registrados antes de volver a intentarlo.",
        );
      }
    });
  }
  return (
    <div className="grid gap-6">
      <SuccessModal
        message={confirmationMessage}
        onClose={() => setConfirmationMessage("")}
      />
      <Card>
        <CardHeader>
          <CardTitle>{draft.id ? "Editar asistencia" : "Registrar partido"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4">
            <fieldset disabled={pending} className="grid gap-4 disabled:opacity-60">
              <MatchDetails draft={draft} setDraft={setDraft} />
              <AttendancePlayers
                draft={draft}
                setDraft={setDraft}
                players={players}
                calledPlayerIds={calledPlayerIds}
                unresolvedConvokedNames={
                  draft.fixtureId === initial.fixtureId
                    ? unresolvedConvokedNames
                    : noCallUp
                }
              />
              <div className="flex gap-2">
                <Button type="submit" disabled={!draft.rival}>
                  {pending
                    ? "Guardando…"
                    : draft.id
                      ? "Actualizar asistencia"
                      : "Guardar asistencia"}
                </Button>
                {draft.id ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDraft(empty);
                      setMessage("");
                    }}
                  >
                    Cancelar edición
                  </Button>
                ) : null}
              </div>
            </fieldset>
            {message ? (
              <p
                role={success ? "status" : "alert"}
                className={
                  success ? "text-sm text-emerald-700" : "text-destructive text-sm"
                }
              >
                {message}
              </p>
            ) : null}
          </form>
        </CardContent>
      </Card>
      <RegisteredMatches matches={matches} pending={pending} edit={edit} />
    </div>
  );
}
