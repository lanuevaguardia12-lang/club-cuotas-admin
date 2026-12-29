import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { normalizeText } from "@/lib/normalize-text";
import type { LeagueFixtureMatch } from "@/types/fixture";
import type { AttendanceMatch, MatchRecord } from "@/types/match-attendance";

function opponent(value: string) {
  return normalizeText(value.replace(/\s*\(copa\)$/i, "")).trim();
}

/** Prefer explicit links. Older records may use the scheduled day or the actual match day. */
export function historyMatcher(
  records: AttendanceMatch[],
  fixtures: LeagueFixtureMatch[],
) {
  const links = new Map<string, MatchRecord>();
  const taken = new Set(records.flatMap((r) => (r.fixtureId ? [r.fixtureId] : [])));
  for (const record of records) {
    if (record.fixtureId) {
      links.set(record.fixtureId, record);
      continue;
    }
    if (record.sourceType === "friendly" || /^amistoso\b/i.test(record.rival)) continue;
    const rival = opponent(record.rival);
    if (!rival) continue;
    const candidates = fixtures.filter((f) => {
      if (!f.dateIso || taken.has(f.id)) return false;
      const name = opponent(f.localTeam === APP_TEAM_NAME ? f.visitorTeam : f.localTeam);
      const distance = Math.abs(Date.parse(f.dateIso) - Date.parse(record.date));
      return (
        (name === rival && distance <= 2 * 86400000) ||
        (distance === 0 && rival.length >= 4 && name.startsWith(rival + " "))
      );
    });
    const exact = candidates.filter((f) => f.dateIso === record.date);
    const match =
      exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : null;
    if (match && !links.has(match.id)) links.set(match.id, record);
  }
  return (_records: MatchRecord[], fixture: LeagueFixtureMatch) => links.get(fixture.id);
}
