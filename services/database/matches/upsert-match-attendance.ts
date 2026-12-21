import { MatchesStore } from "@/services/database/matches-store";
import { createAttendanceRoster } from "@/services/database/matches/attendance-roster";
import type { PlayerDirectoryData } from "@/types/players";
import { matchAttendanceSchema } from "@/lib/match-attendance";
import { getAttendanceFixtureRival } from "@/lib/match-registration-form";
import { createId } from "@/services/database/records/shared/id";
import {
  formatClubFormTimestamp,
  parseClubDateTime,
} from "@/services/database/records/shared/dates";
import { invalidateAttendanceCache } from "@/services/database/matches/invalidate-attendance-cache";
import type {
  AttendanceMatch,
  UpsertMatchAttendanceInput,
} from "@/types/match-attendance";

/** Preserve the original fixture, opponent and timestamp on edits and retries. */
export async function upsertMatchAttendance(
  input: UpsertMatchAttendanceInput,
  getPlayers: () => Promise<PlayerDirectoryData>,
): Promise<string> {
  const store = new MatchesStore();
  const parsed = matchAttendanceSchema.parse(input);
  const [matches, directory] = await Promise.all([
    parsed.id || parsed.fixtureId
      ? store.list({
          includeParticipants: true,
          id: parsed.id,
          fixtureId: parsed.fixtureId,
        })
      : [],
    getPlayers(),
  ]);
  const roster = createAttendanceRoster(directory);
  const existing = parsed.id
    ? matches.find((match) => match.id === parsed.id)
    : parsed.fixtureId
      ? matches.find((match) => match.fixtureId === parsed.fixtureId)
      : undefined;
  if (parsed.id && !existing) throw new Error("No se encontró el partido para editar.");
  const rival =
    existing?.rival ??
    (parsed.fixtureId
      ? await getAttendanceFixtureRival(parsed.fixtureId, parsed.date)
      : parsed.rival);
  if (!rival) throw new Error("No se encontró el partido en el fixture.");
  const participants = roster.forSave(parsed.playerIds, existing);
  const saved: AttendanceMatch = {
    fixtureId: existing?.fixtureId ?? parsed.fixtureId,
    id: existing?.id || createId("match"),
    date: parsed.date,
    period: parsed.date.slice(0, 7),
    rival,
    sourceType: parsed.sourceType,
    venue: parsed.venue,
    coachAttended: parsed.coachAttended,
    players: participants.map((p) => p.playerName),
    loadedAt:
      existing?.loadedAt ||
      parseClubDateTime(formatClubFormTimestamp(new Date())) ||
      parsed.date,
  };
  await store.save(saved, participants);
  invalidateAttendanceCache();
  return saved.id;
}
