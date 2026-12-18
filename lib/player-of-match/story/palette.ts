import { type PlayerOfMatchMatch } from "@/types/player-of-match";

export interface MvpStoryPalette {
  accent: string;
  avatarFillEnd: string;
  avatarFillStart: string;
  avatarInitialColor: string;
  avatarShadow: string;
  backgroundEnd: string;
  backgroundMiddle: string;
  backgroundStart: string;
  baseEnd: string;
  baseMiddle: string;
  baseStart: string;
  baseStroke: string;
  featuredRankColor: string;
  featuredStroke: string;
  footerColor: string;
  frameStroke: string;
  lowerGlow: string;
  metaColor: string;
  nameColor: string;
  rankColor: string;
  rivalColor: string;
  scoreBackground: string;
  scoreStroke: string;
  scoreTextColor: string;
  stripeStroke: string;
  titleColor: string;
  titleShadow: string;
  topGlow: string;
}

const DEFAULT_MVP_STORY_PALETTE: MvpStoryPalette = {
  accent: "#f4ce0f",
  avatarFillEnd: "#66c7ef",
  avatarFillStart: "#eaf8ff",
  avatarInitialColor: "#012f77",
  avatarShadow: "rgba(102,220,255,0.38)",
  backgroundEnd: "#020916",
  backgroundMiddle: "#012f77",
  backgroundStart: "#06162f",
  baseEnd: "rgba(1,47,119,0.82)",
  baseMiddle: "rgba(102,220,255,0.2)",
  baseStart: "rgba(255,255,255,0.2)",
  baseStroke: "rgba(102,220,255,0.58)",
  featuredRankColor: "#f4ce0f",
  featuredStroke: "rgba(244,206,15,0.65)",
  footerColor: "rgba(255,255,255,0.72)",
  frameStroke: "rgba(102,220,255,0.36)",
  lowerGlow: "rgba(102,220,255,0.2)",
  metaColor: "rgba(255,255,255,0.9)",
  nameColor: "#ffffff",
  rankColor: "#ffffff",
  rivalColor: "#f4ce0f",
  scoreBackground: "rgba(0,36,93,0.66)",
  scoreStroke: "rgba(102,220,255,0.42)",
  scoreTextColor: "rgba(255,255,255,0.94)",
  stripeStroke: "rgba(102,220,255,0.12)",
  titleColor: "#ffffff",
  titleShadow: "rgba(102,220,255,0.28)",
  topGlow: "rgba(0,148,220,0.72)",
};

const CUP_MVP_STORY_PALETTE: MvpStoryPalette = {
  accent: "#fff2b8",
  avatarFillEnd: "#ffe1a0",
  avatarFillStart: "#fff7df",
  avatarInitialColor: "#15304a",
  avatarShadow: "rgba(18,11,2,0.28)",
  backgroundEnd: "#2d1b03",
  backgroundMiddle: "#b9780f",
  backgroundStart: "#251604",
  baseEnd: "rgba(22,15,8,0.74)",
  baseMiddle: "rgba(17,24,39,0.44)",
  baseStart: "rgba(255,255,255,0.18)",
  baseStroke: "rgba(255,225,160,0.48)",
  featuredRankColor: "#fff2b8",
  featuredStroke: "rgba(255,225,160,0.72)",
  footerColor: "rgba(255,240,184,0.8)",
  frameStroke: "rgba(255,228,163,0.46)",
  lowerGlow: "rgba(18,48,71,0.28)",
  metaColor: "#fff0b8",
  nameColor: "#fff8df",
  rankColor: "#fff8df",
  rivalColor: "#fff2b8",
  scoreBackground: "rgba(22,15,8,0.58)",
  scoreStroke: "rgba(255,225,160,0.42)",
  scoreTextColor: "#fff8df",
  stripeStroke: "rgba(255,241,194,0.12)",
  titleColor: "#fff8df",
  titleShadow: "rgba(18,11,2,0.64)",
  topGlow: "rgba(255,212,106,0.62)",
};

const FRIENDLY_MVP_STORY_PALETTE: MvpStoryPalette = {
  accent: "#0b2d68",
  avatarFillEnd: "#dbeafe",
  avatarFillStart: "#ffffff",
  avatarInitialColor: "#0b2d68",
  avatarShadow: "rgba(15,47,102,0.18)",
  backgroundEnd: "#ffffff",
  backgroundMiddle: "#f2f7ff",
  backgroundStart: "#ffffff",
  baseEnd: "rgba(255,255,255,0.96)",
  baseMiddle: "rgba(234,242,255,0.94)",
  baseStart: "rgba(255,255,255,0.96)",
  baseStroke: "rgba(29,78,216,0.28)",
  featuredRankColor: "#0b2d68",
  featuredStroke: "rgba(29,78,216,0.46)",
  footerColor: "rgba(11,45,104,0.78)",
  frameStroke: "rgba(29,78,216,0.28)",
  lowerGlow: "rgba(29,78,216,0.13)",
  metaColor: "#0f3d82",
  nameColor: "#0b2d68",
  rankColor: "#0b2d68",
  rivalColor: "#0b2d68",
  scoreBackground: "#dbeafe",
  scoreStroke: "rgba(29,78,216,0.18)",
  scoreTextColor: "#0f3d82",
  stripeStroke: "rgba(147,197,253,0.28)",
  titleColor: "#0b2d68",
  titleShadow: "rgba(147,197,253,0.34)",
  topGlow: "rgba(191,219,254,0.88)",
};

export function getMvpStoryPalette(
  sourceType: PlayerOfMatchMatch["sourceType"],
): MvpStoryPalette {
  if (sourceType === "cup") {
    return CUP_MVP_STORY_PALETTE;
  }

  if (sourceType === "friendly") {
    return FRIENDLY_MVP_STORY_PALETTE;
  }

  return DEFAULT_MVP_STORY_PALETTE;
}
