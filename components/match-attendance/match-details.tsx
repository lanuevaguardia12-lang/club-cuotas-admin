import type { Dispatch, SetStateAction } from "react";
import type { MatchAttendanceDraft } from "@/lib/match-attendance";
const field = "border-input bg-background w-full rounded-md border px-3 py-2";

export function MatchDetails({
  draft,
  setDraft,
}: {
  draft: MatchAttendanceDraft;
  setDraft: Dispatch<SetStateAction<MatchAttendanceDraft>>;
}) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          Fecha
          <input
            required
            type="date"
            value={draft.date.slice(0, 10)}
            onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            className={field}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Rival
          <input
            readOnly
            aria-readonly="true"
            placeholder="Abrí el partido desde el fixture"
            value={draft.rival}
            className={field}
          />
        </label>
        <label className="grid gap-1 text-sm">
          Competencia
          <select
            required
            aria-label="Competencia"
            value={draft.sourceType}
            onChange={(e) =>
              setDraft({
                ...draft,
                sourceType: e.target.value as MatchAttendanceDraft["sourceType"],
              })
            }
            className={field}
          >
            <option value="">Elegí la competencia</option>
            <option value="league">Liga</option>
            <option value="cup">Copa</option>
            <option value="friendly">Amistoso</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          Condición
          <select
            required
            aria-label="Condición"
            value={draft.venue}
            onChange={(e) =>
              setDraft({
                ...draft,
                venue: e.target.value as MatchAttendanceDraft["venue"],
              })
            }
            className={field}
          >
            <option value="">Elegí local o visitante</option>
            <option value="Local">Local</option>
            <option value="Visitante">Visitante</option>
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={draft.coachAttended}
          onChange={(e) => setDraft({ ...draft, coachAttended: e.target.checked })}
        />
        Asistió el DT
      </label>
    </>
  );
}
