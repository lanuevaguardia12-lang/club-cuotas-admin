import { type LeagueFixtureData, type FixturePlayerOption } from "@/types/fixture";
import { type TeamProfile } from "@/types/teams";

export interface FixtureContentProps {
  activeTab?: string;
  canManage?: boolean;
  canRegisterPlayers?: boolean;
  canShareAlternateResultFormats?: boolean;
  canUploadMedia?: boolean;
  coachName?: string;
  data: LeagueFixtureData;
  playerOptions?: FixturePlayerOption[];
  selectedRoundKeys?: string[];
  selectedTeamNames?: string[];
  teamProfiles?: TeamProfile[];
}
