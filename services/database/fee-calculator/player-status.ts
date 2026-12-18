import { type PlayerRecord, type PlayerDirectoryStatus } from "@/types/players";
import { buildPlayerLookupKeys } from "@/services/database/players/identity";
import {
  type FeeCalculatorPlayerStatusRecord,
  type FeeCalculatorPlayer,
} from "@/types/fee-calculator";

export function mapPlayerToFeeCalculatorPlayer(
  player: PlayerRecord,
  statusMap: Map<string, PlayerDirectoryStatus>,
): FeeCalculatorPlayer {
  const status = getFeeCalculatorPlayerStatus(player, statusMap);

  return {
    id: player.id,
    name: player.name,
    category: player.category,
    status,
  };
}

/** El estado mensual tiene prioridad y la ausencia de un registro indica actividad. */
export function getFeeCalculatorPlayerStatus(
  player: PlayerRecord,
  statusMap: Map<string, PlayerDirectoryStatus>,
) {
  const lookupKeys = buildPlayerLookupKeys(
    player.id,
    player.name,
    player.email,
    player.phone,
  );

  for (const key of lookupKeys) {
    const status = statusMap.get(key);

    if (status) {
      return status;
    }
  }

  return "active";
}

export function buildFeeCalculatorPlayerStatusMap(
  playerStatuses: FeeCalculatorPlayerStatusRecord[],
  period: string,
) {
  return playerStatuses
    .filter((status) => status.period === period)
    .reduce<Map<string, PlayerDirectoryStatus>>((map, status) => {
      map.set(status.playerId, status.status);

      for (const key of buildPlayerLookupKeys(status.playerId, status.playerName)) {
        map.set(key, status.status);
      }

      return map;
    }, new Map());
}
