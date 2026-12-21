import "server-only";
import { type AuthRole } from "@/types/auth";
import { type AccountUser } from "@/types/account";
import { type PlayerDirectoryItem } from "@/types/players";

export interface BirthdayPerson {
  id: string;
  userId?: string;
  playerId?: string;
  role: AuthRole;
  name: string;
  birthDate: string;
}

export function buildBirthdayPeople(
  accountUsers: AccountUser[],
  players: PlayerDirectoryItem[],
) {
  const activePlayers = players.filter((player) => player.status !== "inactive");
  const peopleById = new Map<string, BirthdayPerson>();

  for (const player of activePlayers) {
    peopleById.set(player.id, {
      id: player.id,
      playerId: player.id,
      role: "player",
      name: player.name,
      birthDate: player.birthDate,
    });
  }

  const inactivePlayerIds = new Set(
    players.filter((player) => player.status === "inactive").map((player) => player.id),
  );

  for (const account of accountUsers) {
    if (account.role === "admin") {
      continue;
    }

    if (account.playerId && inactivePlayerIds.has(account.playerId)) {
      continue;
    }

    const id = account.playerId || account.userId;
    const existing = peopleById.get(id);

    peopleById.set(id, {
      id,
      userId: account.userId,
      playerId: account.playerId || existing?.playerId,
      role: account.role,
      name: account.name || existing?.name || account.username,
      birthDate: account.birthDate || existing?.birthDate || "",
    });
  }

  return Array.from(peopleById.values()).filter((person) => person.birthDate);
}

export function isBirthdayOnDate(birthDate: string, dateIso: string) {
  const birthday = getBirthMonthDay(birthDate);

  return Boolean(birthday && birthday === dateIso.slice(5, 10));
}

function getBirthMonthDay(value: string) {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const iso = trimmed.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);

  if (iso) {
    return `${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  }

  const local = trimmed.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);

  if (local) {
    return `${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}`;
  }

  return null;
}
