import { type LeagueFixtureMatch } from "@/types/fixture";

export interface SharePlatePalette {
  accent: string;
  backgroundEnd: string;
  backgroundMiddle: string;
  backgroundStart: string;
  frameStroke: string;
  jerseyText: string;
  listMiddle: string;
  rowPrimary: string;
  rowSecondary: string;
  stripeStroke: string;
  titleShadow: string;
  topGlow: string;
}

const DEFAULT_SHARE_PLATE_PALETTE: SharePlatePalette = {
  accent: "#f4ce0f",
  backgroundEnd: "#020916",
  backgroundMiddle: "#013a86",
  backgroundStart: "#06162f",
  frameStroke: "rgba(102,220,255,0.36)",
  jerseyText: "#012f77",
  listMiddle: "rgba(0,148,220,0.2)",
  rowPrimary: "rgba(255,255,255,0.1)",
  rowSecondary: "rgba(2,9,22,0.26)",
  stripeStroke: "rgba(102,220,255,0.12)",
  titleShadow: "rgba(102,220,255,0.34)",
  topGlow: "rgba(0,148,220,0.72)",
};

const CUP_SHARE_PLATE_PALETTE: SharePlatePalette = {
  accent: "#fff2b8",
  backgroundEnd: "#2d1b03",
  backgroundMiddle: "#b9780f",
  backgroundStart: "#251604",
  frameStroke: "rgba(255,228,163,0.46)",
  jerseyText: "#15304a",
  listMiddle: "rgba(17,24,39,0.44)",
  rowPrimary: "rgba(255,255,255,0.13)",
  rowSecondary: "rgba(22,15,8,0.34)",
  stripeStroke: "rgba(255,241,194,0.12)",
  titleShadow: "rgba(18,11,2,0.64)",
  topGlow: "rgba(255,212,106,0.62)",
};

export function getCompetitionSharePlatePalette(
  kind: LeagueFixtureMatch["competitionKind"],
): SharePlatePalette {
  return kind === "cup" ? CUP_SHARE_PLATE_PALETTE : DEFAULT_SHARE_PLATE_PALETTE;
}
