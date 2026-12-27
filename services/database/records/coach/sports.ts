import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { normalizeText } from "@/lib/normalize-text";
import { buildTeamStats } from "@/lib/team-stats";
import type { LeagueFixtureMatch } from "@/types/fixture";

export type CoachAttendance = {
  date: string;
  rival: string;
  kind: string | null;
  fixtureId: string | null;
};

export function coachStats(
  records: CoachAttendance[],
  fixtures: LeagueFixtureMatch[],
  year: number,
  today: string,
) {
  const season = records.filter(
    (row) => row.date.startsWith(year + "-") && row.date <= today,
  );
  const available = fixtures.filter(
    (match) =>
      match.isClubMatch && !match.involvesBye && match.dateIso && match.dateIso <= today,
  );
  const linked = new Set(season.map((row) => row.fixtureId).filter(Boolean));
  const chosen = new Set(available.filter((match) => linked.has(match.id)));

  // En las cargas antiguas falta el ID. Para la copa hay fechas nocturnas
  // registradas al día siguiente en el fixture. Exigimos un rival único.
  for (const row of season) {
    if (row.fixtureId || row.kind === "friendly") continue;
    const candidates = available.filter((match) => {
      if (chosen.has(match)) return false;
      // La liga clasifica la promoción como copa. La asistencia de la ida
      // se registró como liga, con el mismo rival y la misma fecha.
      const promotion =
        row.kind === "league" &&
        match.competitionKind === "cup" &&
        match.dateIso === row.date &&
        /\bpromocion\b/.test(normalizeText(match.categoryName ?? ""));
      if (row.kind && row.kind !== match.competitionKind && !promotion) return false;
      const rival =
        match.localTeam === APP_TEAM_NAME ? match.visitorTeam : match.localTeam;
      return normalizeText(rival) === normalizeText(row.rival);
    });
    const sameDay = candidates.filter((match) => match.dateIso === row.date);
    const options =
      sameDay.length || row.kind !== "cup"
        ? sameDay
        : candidates.filter(
            (match) => Date.parse(match.dateIso!) - Date.parse(row.date) === 86400000,
          );
    if (options.length === 1) chosen.add(options[0]);
  }

  const { played, wins, draws, losses, effectiveness } = buildTeamStats(
    [...chosen],
    APP_TEAM_NAME,
  );
  return {
    year,
    directed: season.length,
    played,
    wins,
    draws,
    losses,
    effectiveness: played ? effectiveness : null,
  };
}
