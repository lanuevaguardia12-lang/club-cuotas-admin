import { AppRecordStore } from "@/services/database/app-record-store";
import { DataServiceError } from "@/services/data-service-error";
import { loadMatchSources } from "@/services/database/player-of-match/load-voting-sources";
import { isEditablePlayerOfMatchRecord } from "@/services/database/player-of-match/match-identity";
import { uniquePlayerNames } from "@/services/database/matches/player-names";
import { mergePlayerOfMatchMatches } from "@/services/database/records/matches/merge-fixture";
import {
  applyPlayerOfMatchOverrides,
  type PlayerOfMatchOverrideRecord,
} from "@/services/database/records/matches/overrides";
import { invalidatePlayerOfMatchCache } from "@/services/database/records/shared/cache";
import type { UpdatePlayerOfMatchMatchInput } from "@/types/player-of-match";

/** Allow overrides only for editable friendlies, keeping official fixtures intact. */
export async function updatePlayerOfMatchMatch(input: UpdatePlayerOfMatchMatchInput) {
  const { sheetMatches, fixtureMatches, overrides } = await loadMatchSources();
  const matches = applyPlayerOfMatchOverrides(
    mergePlayerOfMatchMatches(sheetMatches, fixtureMatches),
    overrides,
  );
  const match = matches.find((candidate) => candidate.id === input.matchId);
  if (!match)
    throw new DataServiceError(
      "No se encontró el partido para editar.",
      "CONFIGURATION_ERROR",
    );
  if (!isEditablePlayerOfMatchRecord(match) || input.sourceType !== "friendly")
    throw new DataServiceError(
      "Solo se pueden editar partidos amistosos cargados desde el formulario.",
      "CONFIGURATION_ERROR",
    );
  const players = uniquePlayerNames(input.players);
  if (players.length < 2)
    throw new DataServiceError(
      "Cargá al menos dos jugadores para habilitar la votación.",
      "CONFIGURATION_ERROR",
    );
  const override: PlayerOfMatchOverrideRecord = {
    matchId: input.matchId,
    date: input.date,
    rival: input.rival.trim(),
    sourceType: input.sourceType,
    players,
    updatedByUserId: input.updatedByUserId,
    updatedByName: input.updatedByName,
    updatedAt: new Date().toISOString(),
  };
  await new AppRecordStore().save(
    "player-of-match-overrides",
    override.matchId,
    override,
  );
  invalidatePlayerOfMatchCache();
}
