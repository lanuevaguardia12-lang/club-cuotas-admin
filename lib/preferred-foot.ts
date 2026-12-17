export const PREFERRED_FEET = ["Derecho", "Izquierdo", "Ambos"] as const;
export type PreferredFoot = (typeof PREFERRED_FEET)[number] | "";

export function parsePreferredFoot(value: string): PreferredFoot {
  return PREFERRED_FEET.find((foot) => foot === value) ?? "";
}
