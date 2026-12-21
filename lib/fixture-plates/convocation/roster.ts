import { type FixturePlayerOption } from "@/types/fixture";
import { normalizeName } from "@/lib/fixture-plates/convocation/names";

export interface ConvokedPlayer {
  id: string;
  jerseyNumber: string;
  name: string;
  position: string;
  positionAbbreviation: PlayerLineAbbreviation;
  sortOrder: number;
}

export type PlayerLineAbbreviation = "ARQ" | "DEF" | "DEL" | "MED";

interface ParsedConvocation {
  matched: ConvokedPlayer[];
  missing: string[];
  total: number;
}

export function formatConvocationListText(playerNames: string[]) {
  return playerNames.map((playerName, index) => `${index + 1}. ${playerName}`).join("\n");
}

/** Cruza la lista con el plantel, evita repetir jugadores y conserva los nombres sin resolver. */
export function parseConvocationText(
  text: string,
  playerOptions: FixturePlayerOption[],
): ParsedConvocation {
  const names = extractConvocationNames(text);
  const usedPlayerIds = new Set<string>();
  const matched: ConvokedPlayer[] = [];
  const missing: string[] = [];

  names.forEach((name) => {
    const player = findMatchingPlayer(name, playerOptions, usedPlayerIds);

    if (!player) {
      missing.push(name);
      return;
    }

    usedPlayerIds.add(player.id);
    matched.push({
      id: player.id,
      jerseyNumber: player.jerseyNumber?.trim() ?? "",
      name: player.name,
      position: player.position?.trim() || player.secondPosition?.trim() || "",
      positionAbbreviation: getPositionAbbreviation(
        player.position || player.secondPosition || "",
      ),
      sortOrder: getPositionSortOrder(player.position || player.secondPosition || ""),
    });
  });

  return {
    matched: sortConvokedPlayers(matched),
    missing,
    total: names.length,
  };
}

function extractConvocationNames(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const numberedNames = lines
    .map((line) => line.match(/^(?:\d{1,2}\s*[\).:-]|[-*•])\s*(.+)$/)?.[1])
    .filter((line): line is string => Boolean(line))
    .map(cleanConvocationName)
    .filter(Boolean);

  if (numberedNames.length > 0) {
    return Array.from(new Set(numberedNames));
  }

  return Array.from(
    new Set(
      lines
        .filter((line) => !looksLikeMatchHeader(line))
        .map(cleanConvocationName)
        .filter(Boolean),
    ),
  );
}

function cleanConvocationName(value: string) {
  return value
    .replace(/\([^)]*\)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function looksLikeMatchHeader(value: string) {
  const normalized = normalizeName(value);

  return (
    /\bvs\b/.test(normalized) ||
    /\blng\b/.test(normalized) ||
    /\bhs\b/.test(normalized) ||
    /\bhora\b/.test(normalized)
  );
}

function findMatchingPlayer(
  name: string,
  playerOptions: FixturePlayerOption[],
  usedPlayerIds: Set<string>,
) {
  const targetVariants = getNameVariants(name);
  const exactMatch = playerOptions.find(
    (player) =>
      !usedPlayerIds.has(player.id) &&
      getNameVariants(player.name).some((variant) => targetVariants.includes(variant)),
  );

  if (exactMatch) {
    return exactMatch;
  }

  const targetTokens = normalizeName(name)
    .split(" ")
    .filter((token) => token.length > 1);

  if (targetTokens.length < 2) {
    return undefined;
  }

  const tokenMatches = playerOptions.filter((player) => {
    if (usedPlayerIds.has(player.id)) {
      return false;
    }

    const playerTokens = new Set(normalizeName(player.name).split(" "));

    return targetTokens.every((token) => playerTokens.has(token));
  });

  return tokenMatches.length === 1 ? tokenMatches[0] : undefined;
}

function getNameVariants(value: string) {
  const variants = [normalizeName(value)];
  const parts = value
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 2) {
    variants.push(normalizeName(`${parts[1]} ${parts[0]}`));
  }

  return Array.from(new Set(variants.filter(Boolean)));
}

function sortConvokedPlayers(players: ConvokedPlayer[]) {
  return [...players].sort((left, right) => {
    if (left.sortOrder !== right.sortOrder) {
      return left.sortOrder - right.sortOrder;
    }

    const leftNumber = Number(left.jerseyNumber);
    const rightNumber = Number(right.jerseyNumber);

    if (Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
      return leftNumber - rightNumber || left.name.localeCompare(right.name, "es");
    }

    return left.name.localeCompare(right.name, "es");
  });
}

function getPositionAbbreviation(position: string): PlayerLineAbbreviation {
  const normalized = normalizeName(position);

  if (normalized.includes("arquero")) {
    return "ARQ";
  }

  if (
    normalized.includes("defensor") ||
    normalized.includes("lateral izquierdo") ||
    normalized.includes("lateral derecho")
  ) {
    return "DEF";
  }

  if (normalized.includes("extremo") || normalized.includes("delantero")) {
    return "DEL";
  }

  return "MED";
}

function getPositionSortOrder(position: string) {
  const abbreviation = getPositionAbbreviation(position);
  const orders: Record<PlayerLineAbbreviation, number> = {
    ARQ: 0,
    DEF: 1,
    MED: 2,
    DEL: 3,
  };

  return orders[abbreviation];
}

export function formatDisplayPersonName(value: string) {
  return value
    .toLocaleLowerCase("es-AR")
    .replace(
      /(^|[\s'-])(\S)/g,
      (_match, separator: string, letter: string) =>
        `${separator}${letter.toLocaleUpperCase("es-AR")}`,
    )
    .trim();
}
