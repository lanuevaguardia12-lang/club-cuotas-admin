import type { PlayerDirectoryItem } from "@/types/players";

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** Normalize fields once per directory snapshot, keeping matches within a single field. */
export function createPlayerSearch(players: PlayerDirectoryItem[]) {
  const fields = players.map((player) =>
    [
      player.name,
      player.phone,
      player.email,
      player.category,
      player.dni,
      player.jerseyNumber,
      player.birthDate,
      player.position,
      player.secondPosition,
      player.notes,
    ].map(normalize),
  );
  return (query: string) => {
    const key = normalize(query);
    return key
      ? players.filter((_, index) => fields[index].some((value) => value.includes(key)))
      : players;
  };
}
