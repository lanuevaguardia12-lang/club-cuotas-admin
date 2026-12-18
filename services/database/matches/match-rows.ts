import type { AttendanceMatch } from "@/types/match-attendance";

export const matchStorageHeaders = [
  "id",
  "fecha",
  "rival",
  "competencia",
  "jugadores",
  "sede",
  "dt",
  "marca_temporal",
];

/** Keep the column order used by the fee calculator and historical imports. */
export function buildMatchStorageRow(match: AttendanceMatch) {
  return [
    match.id,
    match.date,
    match.rival,
    match.sourceType ?? "",
    match.players.join("\n"),
    match.venue,
    match.coachAttended ? "si" : "no",
    match.loadedAt,
  ];
}
