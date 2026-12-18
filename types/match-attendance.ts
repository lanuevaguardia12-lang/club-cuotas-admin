import type { DataSourceState } from "@/types/dashboard";
import type { LeagueCompetitionKind } from "@/types/fixture";
import type { PlayerDirectoryItem } from "@/types/players";

export interface AttendanceMatch {
  fixtureId?: string;
  id: string;
  date: string;
  period: string;
  rival: string;
  sourceType?: LeagueCompetitionKind;
  players: string[];
  participantPlayerIds?: string[];
  participants?: { playerName: string; playerId?: string }[];
  venue: string;
  coachAttended: boolean;
  loadedAt: string;
}
export interface UpsertMatchAttendanceInput {
  fixtureId?: string;
  id?: string;
  date: string;
  rival: string;
  sourceType: LeagueCompetitionKind;
  venue: string;
  coachAttended: boolean;
  playerIds: string[];
}
export interface MatchAttendanceData {
  matches: AttendanceMatch[];
  players: PlayerDirectoryItem[];
  source: DataSourceState;
}

export interface MatchRecord {
  id: string;
  legacyIds?: string[];
  date: string;
  period: string;
  rival: string;
  sourceType?: LeagueCompetitionKind;
  sourceLabel?: string;
  resultLabel?: string;
  canEdit?: boolean;
  localTeam?: string;
  visitorTeam?: string;
  players: string[];
  participants?: AttendanceMatch["participants"];
  venue: string;
  coachAttended: boolean;
  loadedAt: string;
}
