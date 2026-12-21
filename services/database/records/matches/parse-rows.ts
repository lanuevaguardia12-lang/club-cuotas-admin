import "server-only";
import type { PlayerRecord } from "@/types/players";
import type { MatchRecord } from "@/types/match-attendance";
import {
  createMatchPlayerNameResolver,
  uniquePlayerNames,
} from "@/services/database/matches/player-names";
import { rowsToRecords, pick, normalizeText } from "@/services/database/record-fields";
import {
  parseClubDateTime,
  getPeriodFromDate,
} from "@/services/database/records/shared/dates";
import { parseLooseBoolean } from "@/services/database/records/shared/boolean";
import { splitPlayerNames } from "@/services/database/records/shared/player-list";
import { getCurrentPeriod } from "@/lib/fee-calculator/periods";
import {
  createMatchMergeKey,
  mergeMatchRecords,
} from "@/services/database/records/matches/merge-rows";
import type { LeagueCompetitionKind } from "@/types/fixture";
import { createClubPlayerId } from "@/services/database/players/identity";

export function mapRowsToMatches(
  rows: unknown[][],
  playerRecords: PlayerRecord[] = [],
): MatchRecord[] {
  const matchesByKey = new Map<string, MatchRecord>();
  const resolvePlayerName = createMatchPlayerNameResolver(playerRecords);

  for (const record of rowsToRecords(rows)) {
    const date = parseClubDateTime(
      pick(record, [
        "fecha",
        "fecha_partido",
        "fecha_del_partido",
        "fecha_y_hora",
        "fecha_hora",
        "date",
        "dia",
        "dia_partido",
        "dia_del_partido",
      ]),
    );
    const loadedAt =
      parseClubDateTime(
        pick(record, [
          "marca_temporal",
          "timestamp",
          "created_at",
          "creado_en",
          "fecha_carga",
        ]),
      ) ?? date;
    const rival = pick(record, ["rival", "oponente", "contrario"]) || "Rival";
    const sourceType = parsePlayerOfMatchCompetition(
      pick(record, [
        "competencia",
        "competition",
        "tipo_competencia",
        "tipo_de_competencia",
        "torneo_copa_amistoso",
        "tipo",
      ]),
    );
    const venue = pick(record, [
      "local_visitante",
      "local_o_visitante",
      "condicion",
      "sede",
      "venue",
    ]);
    const coachAttended = parseLooseBoolean(
      pick(record, [
        "asistio_joaco",
        "asistio_joaco_",
        "asistencia_joaco",
        "joaco",
        "dt",
      ]),
    );
    const rawPlayers = pick(record, [
      "jugadores_que_ingresaron",
      "jugadores_que_jugaron",
      "jugadores_que_jugaron_el_partido",
      "jugadores_que_asistieron",
      "jugadores_presentes",
      "jugadores_del_partido",
      "jugadores",
      "presentes",
      "players",
      "ingresaron",
      "jugaron",
      "asistieron",
    ]);
    const matchPlayers = splitPlayerNames(rawPlayers).map(resolvePlayerName);

    if (!date || matchPlayers.length === 0) {
      continue;
    }

    const rawId = pick(record, ["id", "partido_id", "match_id"]);
    const match: MatchRecord = {
      id: rawId || createMatchId(date, rival),
      date,
      period: getPeriodFromDate(date) ?? getCurrentPeriod(),
      rival,
      players: uniquePlayerNames(matchPlayers),
      venue,
      coachAttended,
      loadedAt: loadedAt ?? date,
    };

    if (sourceType) {
      match.sourceType = sourceType;
    }

    const key = createMatchMergeKey(match);
    const existing = matchesByKey.get(key);

    matchesByKey.set(key, existing ? mergeMatchRecords(existing, match) : match);
  }

  return [...matchesByKey.values()].sort((left, right) =>
    left.date.localeCompare(right.date),
  );
}

function parsePlayerOfMatchCompetition(value: string): LeagueCompetitionKind | undefined {
  const normalized = normalizeText(value);

  if (!normalized) {
    return undefined;
  }

  if (normalized.includes("amistoso") || normalized === "friendly") {
    return "friendly";
  }

  if (normalized.includes("copa") || normalized === "cup") {
    return "cup";
  }

  if (
    normalized.includes("torneo") ||
    normalized.includes("liga") ||
    normalized === "league"
  ) {
    return "league";
  }

  return undefined;
}

function createMatchId(date: string, rival: string) {
  const rivalId = createClubPlayerId(rival) || "rival";

  return `match-${date}-${rivalId}`;
}
