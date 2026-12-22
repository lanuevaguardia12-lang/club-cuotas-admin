import {
  buildPlayerLookupKeys,
  createClubPlayerId,
  normalizeClubPlayerName,
} from "@/services/database/players/identity";
import type { PlayerRecord as ClubPlayer } from "@/types/players";
import type { MatchRecord } from "@/types/match-attendance";

type PlayerRecord = Pick<ClubPlayer, "id" | "name">;

export function uniquePlayerNames(players: string[]) {
  const seen = new Set<string>();

  return players.filter((player) => {
    const key = normalizeClubPlayerName(player);

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

export function findMatchPlayerName(players: string[], value: string) {
  const normalizedValue = normalizeClubPlayerName(value);

  return players.find((player) => normalizeClubPlayerName(player) === normalizedValue);
}

export function canonicalizeMatchRecordsPlayers(
  matches: MatchRecord[],
  playerRecords: PlayerRecord[],
) {
  if (matches.length === 0) {
    return matches;
  }

  const resolvePlayerName = createMatchPlayerNameResolver(playerRecords);

  return matches.map((match) => {
    const players = uniquePlayerNames(match.players.map(resolvePlayerName));
    const didChange =
      players.length !== match.players.length ||
      players.some((playerName, index) => playerName !== match.players[index]);

    return didChange ? { ...match, players } : match;
  });
}

/** Resolve aliases only when a single roster entry owns the name. */
export function createMatchPlayerNameResolver(playerRecords: PlayerRecord[]) {
  const candidatesByKey = buildMatchPlayerCandidatesByKey(playerRecords);

  return (value: string) => {
    const cleanedValue = cleanMatchPlayerNameToken(value);

    if (!cleanedValue || candidatesByKey.size === 0) {
      return cleanedValue;
    }

    const matches = new Map<string, PlayerRecord>();

    for (const key of buildPlayerLookupKeys(value, cleanedValue)) {
      const candidates = candidatesByKey.get(key);

      if (!candidates) {
        continue;
      }

      for (const candidate of candidates.values()) {
        matches.set(getPlayerRecordLookupId(candidate), candidate);
      }
    }

    if (matches.size === 1) {
      const [player] = matches.values();

      return player.name;
    }

    return cleanedValue;
  };
}

function buildMatchPlayerCandidatesByKey(playerRecords: PlayerRecord[]) {
  const candidatesByKey = new Map<string, Map<string, PlayerRecord>>();
  const aliasOwnersByKey = new Map<string, Set<string>>();
  const aliasValuesByPlayerKey = new Map<string, string[]>();

  for (const player of playerRecords) {
    const playerKey = getPlayerRecordLookupId(player);

    if (!playerKey) {
      continue;
    }

    for (const key of buildPlayerLookupKeys(
      player.id,
      player.name,
      createClubPlayerId(player.name),
    )) {
      addPlayerCandidate(candidatesByKey, key, player);
    }

    const aliasValues = buildMatchPlayerNameAliases(player.name);

    aliasValuesByPlayerKey.set(playerKey, aliasValues);

    for (const aliasValue of aliasValues) {
      for (const aliasKey of buildPlayerLookupKeys(aliasValue)) {
        const owners = aliasOwnersByKey.get(aliasKey) ?? new Set<string>();

        owners.add(playerKey);
        aliasOwnersByKey.set(aliasKey, owners);
      }
    }
  }

  for (const player of playerRecords) {
    const playerKey = getPlayerRecordLookupId(player);
    const aliasValues = aliasValuesByPlayerKey.get(playerKey) ?? [];

    for (const aliasValue of aliasValues) {
      for (const aliasKey of buildPlayerLookupKeys(aliasValue)) {
        if ((aliasOwnersByKey.get(aliasKey)?.size ?? 0) === 1) {
          addPlayerCandidate(candidatesByKey, aliasKey, player);
        }
      }
    }
  }

  return candidatesByKey;
}

function addPlayerCandidate(
  candidatesByKey: Map<string, Map<string, PlayerRecord>>,
  key: string,
  player: PlayerRecord,
) {
  const normalizedKey = String(key).trim();

  if (!normalizedKey) {
    return;
  }

  const candidates =
    candidatesByKey.get(normalizedKey) ?? new Map<string, PlayerRecord>();

  candidates.set(getPlayerRecordLookupId(player), player);
  candidatesByKey.set(normalizedKey, candidates);
}

function getPlayerRecordLookupId(player: PlayerRecord) {
  return (
    player.id || createClubPlayerId(player.name) || normalizeClubPlayerName(player.name)
  );
}

function buildMatchPlayerNameAliases(name: string) {
  const cleanedName = cleanMatchPlayerNameToken(name);
  const parts = cleanedName.split(/\s+/).filter(Boolean);
  const aliases = new Set<string>();

  if (parts.length < 2) {
    return [];
  }

  const firstName = parts[0];
  const lastName = parts[parts.length - 1];
  const givenNames = parts.slice(0, -1).join(" ");

  aliases.add(firstName);
  aliases.add(lastName);
  aliases.add(givenNames);
  aliases.add(`${lastName} ${givenNames}`);
  aliases.add(`${lastName} ${firstName}`);

  if (parts.length > 2) {
    aliases.add(parts.slice(0, 2).join(" "));
    aliases.add(parts.slice(-2).join(" "));
    aliases.add(`${parts.slice(-2).join(" ")} ${givenNames}`);
  }

  aliases.delete(cleanedName);

  return [...aliases].filter(Boolean);
}

function cleanMatchPlayerNameToken(value: string) {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/^[\s#]*(?:\d+|[a-z])[\).:-]\s+/i, "")
    .replace(/^[-*]\s+/, "")
    .replace(/\s+/g, " ")
    .trim();
}
