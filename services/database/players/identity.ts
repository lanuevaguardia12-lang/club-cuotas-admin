import type { PlayerRecord } from "@/types/players";
import { normalizeHeader, normalizeText } from "@/services/database/record-fields";

export function normalizeClubPlayerName(value: string) {
  return normalizeText(value).replace(/\s+/g, " ");
}

export function createClubPlayerId(name: string) {
  const normalized = normalizeClubPlayerName(name);

  if (!normalized) {
    return "";
  }

  return normalizeHeader(normalized).replace(/_/g, "-");
}

export function buildPlayerLookupKeys(...values: Array<string | undefined | null>) {
  const keys = new Set<string>();

  for (const value of values) {
    addPlayerLookupKeys(keys, value);
  }

  return keys;
}

function addPlayerLookupKeys(keys: Set<string>, value?: string | null) {
  const rawValue = String(value ?? "").trim();

  if (!rawValue) {
    return;
  }

  addPlayerLookupKeyVariants(keys, rawValue);

  try {
    const decodedValue = decodeURIComponent(rawValue);

    if (decodedValue !== rawValue) {
      addPlayerLookupKeyVariants(keys, decodedValue);
    }
  } catch {
    // The value can already be a plain ID instead of a URL-encoded segment.
  }
}

function addPlayerLookupKeyVariants(keys: Set<string>, value: string) {
  const trimmedValue = value.trim();
  const normalizedName = normalizeClubPlayerName(trimmedValue);
  const headerKey = normalizeHeader(trimmedValue);

  for (const key of [
    trimmedValue,
    trimmedValue.toLowerCase(),
    trimmedValue.replace(/_/g, "-"),
    trimmedValue.replace(/-/g, "_"),
    normalizedName,
    normalizeHeader(normalizedName),
    createClubPlayerId(normalizedName),
    headerKey,
    headerKey.replace(/_/g, "-"),
  ]) {
    if (key) {
      keys.add(key);
    }
  }
}

export function lookupSetsIntersect(first: Set<string>, second: Set<string>) {
  for (const key of first) {
    if (second.has(key)) {
      return true;
    }
  }

  return false;
}

export function createUniqueClubPlayerId(baseId: string, seenIds: Set<string>) {
  let id = baseId;
  let suffix = 2;

  while (seenIds.has(id)) {
    id = `${baseId}-${suffix}`;
    suffix += 1;
  }

  seenIds.add(id);
  return id;
}

export function normalizeClubPhone(value: string) {
  const digits = value.replace(/\D/g, "");

  if (!digits) {
    return "-";
  }

  if (digits.startsWith("549") || digits.startsWith("54")) {
    return digits;
  }

  const withoutLeadingZero = digits.replace(/^0+/, "");

  if (withoutLeadingZero.startsWith("11") && withoutLeadingZero.length === 10) {
    return `549${withoutLeadingZero}`;
  }

  if (withoutLeadingZero.length === 8) {
    return `54911${withoutLeadingZero}`;
  }

  return withoutLeadingZero;
}

export function playerMatchesLookup(player: PlayerRecord, lookupKeys: Set<string>) {
  return lookupSetsIntersect(
    buildPlayerLookupKeys(player.id, player.name, player.email, player.phone),
    lookupKeys,
  );
}
