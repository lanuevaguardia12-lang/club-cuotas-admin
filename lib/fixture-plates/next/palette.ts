import { type LeagueCompetitionKind } from "@/types/fixture";

export interface SharePlatePalette {
  accent: string;
  accentBorder: string;
  backgroundEnd: string;
  backgroundMiddle: string;
  backgroundStart: string;
  cardMiddle: string;
  cardStroke: string;
  frameStroke: string;
  footerColor: string;
  lowerGlow: string;
  metaBackground: string;
  metaColor: string;
  pillBackground: string;
  roleBackground: string;
  roleStroke: string;
  roleTextColor: string;
  stripeStroke: string;
  teamTextColor: string;
  timeTextColor: string;
  titleColor: string;
  titleShadow: string;
  topGlow: string;
}

const DEFAULT_SHARE_PLATE_PALETTE: SharePlatePalette = {
  accent: "#f4ce0f",
  accentBorder: "rgba(244,206,15,0.62)",
  backgroundEnd: "#020916",
  backgroundMiddle: "#012f77",
  backgroundStart: "#06162f",
  cardMiddle: "rgba(0,148,220,0.18)",
  cardStroke: "rgba(102,220,255,0.5)",
  frameStroke: "rgba(102,220,255,0.36)",
  footerColor: "rgba(255,255,255,0.72)",
  lowerGlow: "rgba(244,206,15,0.15)",
  metaBackground: "rgba(22,15,8,0.45)",
  metaColor: "rgba(255,255,255,0.9)",
  pillBackground: "rgba(255,255,255,0.12)",
  roleBackground: "rgba(1,47,119,0.46)",
  roleStroke: "rgba(255,255,255,0.2)",
  roleTextColor: "rgba(255,255,255,0.86)",
  stripeStroke: "rgba(102,220,255,0.12)",
  teamTextColor: "rgba(255,255,255,0.88)",
  timeTextColor: "#f4ce0f",
  titleColor: "#ffffff",
  titleShadow: "rgba(102,220,255,0.32)",
  topGlow: "rgba(0,148,220,0.72)",
};

const CUP_SHARE_PLATE_PALETTE: SharePlatePalette = {
  accent: "#fff2b8",
  accentBorder: "rgba(255,225,160,0.58)",
  backgroundEnd: "#2d1b03",
  backgroundMiddle: "#b9780f",
  backgroundStart: "#251604",
  cardMiddle: "rgba(17,24,39,0.44)",
  cardStroke: "rgba(255,225,160,0.48)",
  frameStroke: "rgba(255,228,163,0.46)",
  footerColor: "rgba(255,240,184,0.8)",
  lowerGlow: "rgba(18,48,71,0.28)",
  metaBackground: "rgba(22,15,8,0.45)",
  metaColor: "#fff0b8",
  pillBackground: "rgba(255,241,186,0.18)",
  roleBackground: "rgba(21,27,34,0.62)",
  roleStroke: "rgba(255,241,190,0.22)",
  roleTextColor: "#fff5cd",
  stripeStroke: "rgba(255,241,194,0.12)",
  teamTextColor: "#fff8df",
  timeTextColor: "#fff2b8",
  titleColor: "#fff8df",
  titleShadow: "rgba(18,11,2,0.64)",
  topGlow: "rgba(255,212,106,0.62)",
};

const FRIENDLY_SHARE_PLATE_PALETTE: SharePlatePalette = {
  accent: "#0b2d68",
  accentBorder: "rgba(29,78,216,0.18)",
  backgroundEnd: "#ffffff",
  backgroundMiddle: "#f2f7ff",
  backgroundStart: "#ffffff",
  cardMiddle: "rgba(234,242,255,0.94)",
  cardStroke: "rgba(29,78,216,0.28)",
  frameStroke: "rgba(29,78,216,0.28)",
  footerColor: "rgba(11,45,104,0.78)",
  lowerGlow: "rgba(29,78,216,0.13)",
  metaBackground: "#dbeafe",
  metaColor: "#0f3d82",
  pillBackground: "#0b2d68",
  roleBackground: "#dbeafe",
  roleStroke: "rgba(29,78,216,0.18)",
  roleTextColor: "#0f3d82",
  stripeStroke: "rgba(147,197,253,0.28)",
  teamTextColor: "#0b2d68",
  timeTextColor: "#ffffff",
  titleColor: "#0b2d68",
  titleShadow: "rgba(147,197,253,0.34)",
  topGlow: "rgba(191,219,254,0.88)",
};

export function getCompetitionSharePlatePalette(
  kind: LeagueCompetitionKind,
): SharePlatePalette {
  if (kind === "cup") {
    return CUP_SHARE_PLATE_PALETTE;
  }

  if (kind === "friendly") {
    return FRIENDLY_SHARE_PLATE_PALETTE;
  }

  return DEFAULT_SHARE_PLATE_PALETTE;
}
