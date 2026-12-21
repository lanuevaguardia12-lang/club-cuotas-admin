export function areSameTeam(left: string, right: string) {
  return normalizeTeamName(left) === normalizeTeamName(right);
}

function normalizeTeamName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}
