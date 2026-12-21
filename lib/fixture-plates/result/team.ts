export function sameTeam(first: string, second: string) {
  return normalizeTeamKey(first) === normalizeTeamKey(second);
}

export function normalizeTeamKey(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(club|asociacion|deportiva|barrio)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
