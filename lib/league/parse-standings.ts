import "server-only";
import { type LeagueStandingRow } from "@/types/fixture";
import {
  decodeHtml,
  stripTags,
  normalizeTeamName,
  toNumber,
  isSourceTeamName,
} from "@/lib/league/html";

export function parseStandings(html: string): LeagueStandingRow[] {
  const tableMatch =
    /<table[^>]*class=["'][^"']*alt-table[^"']*["'][^>]*>[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/i.exec(
      html,
    );

  if (!tableMatch) {
    return [];
  }

  return [...tableMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
    .map((match) => {
      const rowHtml = match[1];
      const cellTexts = [...rowHtml.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(
        (cell) => decodeHtml(stripTags(cell[1])),
      );
      const teamName = normalizeTeamName(
        decodeHtml(
          stripTags(
            /<span[^>]*class=["'][^"']*team-nm[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(
              rowHtml,
            )?.[1] ??
              cellTexts[1] ??
              "",
          ),
        ),
      );

      if (!teamName) {
        return undefined;
      }

      const goalsFor = toNumber(cellTexts[6]);
      const goalsAgainst = toNumber(cellTexts[7]);

      return {
        position: toNumber(cellTexts[0]),
        teamName,
        played: toNumber(cellTexts[2]),
        won: toNumber(cellTexts[3]),
        drawn: toNumber(cellTexts[4]),
        lost: toNumber(cellTexts[5]),
        goalsFor,
        goalsAgainst,
        goalDifference: goalsFor - goalsAgainst,
        points: toNumber(cellTexts[8]),
        isClub: isSourceTeamName(teamName),
      };
    })
    .filter((row): row is LeagueStandingRow => Boolean(row));
}
