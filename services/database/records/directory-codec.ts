import "server-only";
import {
  playerDirectoryHeaders,
  buildPlayerDirectoryWritableRow,
} from "@/services/database/players/player-rows";
import { mapRowsToPlayerDirectoryItems } from "@/services/database/players/parse-player-rows";
import {
  teamProfileHeaders,
  buildTeamProfileWritableRow,
} from "@/services/database/teams/team-rows";
import { mapRowsToTeamProfiles } from "@/services/database/teams/parse-team-rows";
import {
  accountProfileHeaders,
  mapRowsToAccountProfiles,
  buildAccountProfileWritableRow,
} from "@/services/database/records/accounts/rows";

export const directoryCodec = {
  players: {
    headers: playerDirectoryHeaders,
    parse: mapRowsToPlayerDirectoryItems,
    row: buildPlayerDirectoryWritableRow,
  },
  teams: {
    headers: teamProfileHeaders,
    parse: mapRowsToTeamProfiles,
    row: buildTeamProfileWritableRow,
  },
  accounts: {
    headers: [...accountProfileHeaders, "member_number"],
    parse: mapRowsToAccountProfiles,
    row: buildAccountProfileWritableRow,
  },
};
