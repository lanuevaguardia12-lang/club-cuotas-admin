import { type LeagueCompetitionKind } from "@/types/fixture";

export interface SharePlatePalette {
  accent: string;
  backgroundEnd: string;
  backgroundMiddle: string;
  backgroundStart: string;
  cardMiddle: string;
  cardStroke: string;
  frameStroke: string;
  lowerGlow: string;
  photoShadeEnd: string;
  photoShadeMiddle: string;
  photoShadeStart: string;
  photoSideEdge: string;
  photoSideMiddle: string;
  scorerBackground: string;
  scorerStroke: string;
  scoreWinnerShadow: string;
  stripeStroke: string;
  titleShadow: string;
  topGlow: string;
}

export const DEFAULT_SHARE_PLATE_PALETTE: SharePlatePalette = {
  accent: "#f4ce0f",
  backgroundEnd: "#020916",
  backgroundMiddle: "#012f77",
  backgroundStart: "#06162f",
  cardMiddle: "rgba(0,148,220,0.18)",
  cardStroke: "rgba(102,220,255,0.5)",
  frameStroke: "rgba(102,220,255,0.36)",
  lowerGlow: "rgba(102,220,255,0.18)",
  photoShadeEnd: "rgba(2,9,22,0.86)",
  photoShadeMiddle: "rgba(1,47,119,0.62)",
  photoShadeStart: "rgba(1,18,48,0.68)",
  photoSideEdge: "rgba(1,12,30,0.58)",
  photoSideMiddle: "rgba(0,148,220,0.12)",
  scorerBackground: "rgba(0,36,93,0.72)",
  scorerStroke: "rgba(244,206,15,0.46)",
  scoreWinnerShadow: "rgba(244,206,15,0.2)",
  stripeStroke: "rgba(102,220,255,0.12)",
  titleShadow: "rgba(102,220,255,0.32)",
  topGlow: "rgba(0,148,220,0.72)",
};

const CUP_SHARE_PLATE_PALETTE: SharePlatePalette = {
  accent: "#fff2b8",
  backgroundEnd: "#2d1b03",
  backgroundMiddle: "#b9780f",
  backgroundStart: "#251604",
  cardMiddle: "rgba(17,24,39,0.44)",
  cardStroke: "rgba(255,225,160,0.48)",
  frameStroke: "rgba(255,228,163,0.46)",
  lowerGlow: "rgba(18,48,71,0.28)",
  photoShadeEnd: "rgba(45,27,3,0.88)",
  photoShadeMiddle: "rgba(185,120,15,0.5)",
  photoShadeStart: "rgba(37,22,4,0.72)",
  photoSideEdge: "rgba(37,22,4,0.58)",
  photoSideMiddle: "rgba(18,48,71,0.18)",
  scorerBackground: "rgba(22,15,8,0.58)",
  scorerStroke: "rgba(255,225,160,0.42)",
  scoreWinnerShadow: "rgba(18,11,2,0.64)",
  stripeStroke: "rgba(255,241,194,0.12)",
  titleShadow: "rgba(18,11,2,0.64)",
  topGlow: "rgba(255,212,106,0.62)",
};

export function getCompetitionSharePlatePalette(
  kind: LeagueCompetitionKind,
): SharePlatePalette {
  return kind === "cup" ? CUP_SHARE_PLATE_PALETTE : DEFAULT_SHARE_PLATE_PALETTE;
}
