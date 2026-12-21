import type { PlayerRecord } from "@/types/players";

/** Datos mínimos para mostrar pagos históricos cuando falta la ficha del jugador. */
export function playerFromId(playerId: string): PlayerRecord {
  return {
    id: playerId,
    name: playerId,
    category: "Sin categoria",
    dni: "",
    birthDate: "",
    jerseyNumber: "",
    profilePhotoDataUrl: "",
    position: "",
    secondPosition: "",
    phone: "-",
    email: "",
    monthlyFee: 0,
    observations: "-",
    status: "",
  };
}
