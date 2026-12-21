import "server-only";
import { type LeagueTournamentOption } from "@/types/fixture";

export const FALLBACK_TOURNAMENTS: LeagueTournamentOption[] = [
  {
    id: "329",
    name: "Clausura 2026",
    categories: [
      { id: "4314", name: 'Primera "B"', tournamentId: "329" },
      { id: "4313", name: 'Primera "A"', tournamentId: "329" },
      { id: "4315", name: 'Primera "C"', tournamentId: "329" },
      { id: "4360", name: "Primera Promocion A - B", tournamentId: "329" },
      { id: "4361", name: "Primera Promocion B - C", tournamentId: "329" },
    ],
  },
  {
    id: "327",
    name: "Apertura 2026",
    categories: [
      {
        id: "4201",
        name: 'Primera "C"',
        tournamentId: "327",
      },
      {
        id: "4200",
        name: 'Primera "B"',
        tournamentId: "327",
      },
    ],
  },
  {
    id: "387",
    name: "Copa de Liga 2026",
    categories: [
      {
        id: "4225",
        name: "Primera",
        tournamentId: "387",
      },
    ],
  },
];
