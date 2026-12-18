export function getVoteablePlayers(players: string[], currentPlayerName?: string) {
  const currentPlayerKey = normalizeValue(currentPlayerName);

  if (!currentPlayerKey) {
    return players;
  }

  return players.filter((player) => normalizeValue(player) !== currentPlayerKey);
}

export function normalizeValue(value?: string) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}
