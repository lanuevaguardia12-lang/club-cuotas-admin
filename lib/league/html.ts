import "server-only";
import { APP_TEAM_NAME, SOURCE_TEAM_NAME } from "@/lib/league/config";

export function extractText(html: string, pattern: RegExp) {
  return normalizeWhitespace(decodeHtml(stripTags(pattern.exec(html)?.[1] ?? "")));
}

export function normalizeTeamName(value: string) {
  const normalized = normalizeWhitespace(value);

  return isSourceTeamName(normalized) ? APP_TEAM_NAME : normalized;
}

export function isSourceTeamName(value: string) {
  const normalized = removeAccents(normalizeWhitespace(value)).toLowerCase();

  return (
    normalized === removeAccents(SOURCE_TEAM_NAME).toLowerCase() ||
    normalized === removeAccents(APP_TEAM_NAME).toLowerCase()
  );
}

export function toNumber(value: string | undefined) {
  const parsed = Number(String(value ?? "").replace(/[^\d-]/g, ""));

  return Number.isFinite(parsed) ? parsed : 0;
}

export function stripTags(value: string) {
  return value.replace(/<[^>]*>/g, " ");
}

export function decodeHtml(value: string) {
  const namedEntities: Record<string, string> = {
    amp: "&",
    apos: "'",
    quot: '"',
    nbsp: " ",
    lt: "<",
    gt: ">",
    aacute: "á",
    eacute: "é",
    iacute: "í",
    oacute: "ó",
    uacute: "ú",
    ntilde: "ñ",
    Aacute: "Á",
    Eacute: "É",
    Iacute: "Í",
    Oacute: "Ó",
    Uacute: "Ú",
    Ntilde: "Ñ",
  };

  return value.replace(/&(#x?[0-9a-f]+|[a-zA-Z]+);/g, (entity, code: string) => {
    if (code.startsWith("#x")) {
      return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
    }

    if (code.startsWith("#")) {
      return String.fromCodePoint(Number.parseInt(code.slice(1), 10));
    }

    return namedEntities[code] ?? entity;
  });
}

export function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function formatPersonName(value: string) {
  return normalizeWhitespace(value)
    .toLowerCase()
    .replace(
      /(^|[\s,.'-])([a-záéíóúñ])/g,
      (_match, prefix: string, letter: string) => `${prefix}${letter.toUpperCase()}`,
    );
}

export function normalizeTextKey(value: string) {
  return removeAccents(normalizeWhitespace(value)).toLowerCase();
}

export function removeAccents(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "");
}
