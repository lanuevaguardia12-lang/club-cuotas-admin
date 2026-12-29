import { getCompetitionStageLabel } from "@/lib/league-competition-label";
import { shortMatchDate } from "@/lib/player-of-match/match-summary";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";

export function storyFixture(match: PlayerOfMatchMatch) {
  const labels = { cup: "Copa", friendly: "Amistoso", league: "Liga" };
  const competition =
    getCompetitionStageLabel(match.sourceLabel) || labels[match.sourceType];
  return [competition, shortMatchDate(match.date, true), "vs. " + match.rival]
    .join("   •   ")
    .toLocaleUpperCase("es-AR");
}
