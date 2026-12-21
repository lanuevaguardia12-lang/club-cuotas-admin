import "server-only";
import type { PlayerAttendanceSummary } from "@/types/account";
import { rowsToRecords, pick } from "@/services/database/record-fields";
import { parseDate, parseDateTime } from "@/services/database/record-dates";
import { PLAYER_PROFILE_SEASON_START_DATE } from "@/services/database/player-of-match/attendance-summary";

export interface PlayerAttendanceSnapshotRecord extends PlayerAttendanceSummary {
  id: string;
  playerId: string;
  playerName: string;
  updatedAt: string;
}

export function mapRowsToPlayerAttendanceSnapshots(
  rows: unknown[][],
): PlayerAttendanceSnapshotRecord[] {
  return rowsToRecords(rows)
    .map((record) => {
      const playerId = pick(record, ["jugador_id", "player_id", "id_jugador"]);
      const seasonYear = Number(pick(record, ["temporada", "season_year", "year"]));

      if (!playerId || !Number.isFinite(seasonYear)) {
        return null;
      }

      return {
        id: pick(record, ["id", "snapshot_id"]) || `attendance-${seasonYear}-${playerId}`,
        playerId,
        playerName: pick(record, ["jugador", "player", "nombre"]),
        seasonYear,
        seasonStartDate:
          parseDate(pick(record, ["fecha_inicio", "season_start_date"])) ||
          PLAYER_PROFILE_SEASON_START_DATE,
        totalMatches: parseNumericValue(
          pick(record, ["partidos_totales", "total_matches", "matches"]),
        ),
        attendedMatches: parseNumericValue(
          pick(record, ["partidos_asistidos", "attended_matches", "presentes"]),
        ),
        attendanceRate:
          Number(
            String(
              pick(record, ["porcentaje_asistencia", "attendance_rate", "attendance"]),
            ).replace(",", "."),
          ) || 0,
        bestStreak: parseNumericValue(
          pick(record, ["mejor_racha", "best_streak", "racha_historica", "record_racha"]),
        ),
        currentStreak: parseNumericValue(
          pick(record, ["racha_actual", "current_streak", "streak"]),
        ),
        lastAttendanceDate:
          parseDate(pick(record, ["ultima_asistencia_fecha", "last_attendance_date"])) ||
          "",
        lastAttendanceRival: pick(record, [
          "ultima_asistencia_rival",
          "last_attendance_rival",
        ]),
        calculatedAt:
          parseDateTime(pick(record, ["calculado_en", "calculated_at"])) ?? "",
        updatedAt: parseDateTime(pick(record, ["actualizado_en", "updated_at"])) ?? "",
      } satisfies PlayerAttendanceSnapshotRecord;
    })
    .filter((snapshot): snapshot is PlayerAttendanceSnapshotRecord => Boolean(snapshot));
}

function parseNumericValue(value: string) {
  const parsed = Number(String(value || "").replace(",", "."));

  return Number.isFinite(parsed) ? parsed : 0;
}
