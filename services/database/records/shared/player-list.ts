import "server-only";
import { normalizeText } from "@/services/database/record-fields";

export function splitPlayerNames(value: string) {
  return value
    .split(/[,;\n]/)
    .map((name) => name.trim())
    .filter(Boolean);
}

const allPlayers = new Set([
  "todos",
  "todos activos",
  "todos_activos",
  "all",
  "all_active",
]);

export function parseAssignedPlayerIds(value: string) {
  return normalizeAssignedPlayerIds(splitPlayerNames(value));
}

export function normalizeAssignedPlayerIds(values: string[] = []) {
  return [
    ...new Set(
      values
        .map((value) => value.trim())
        .filter((value) => value && !allPlayers.has(normalizeText(value))),
    ),
  ];
}
