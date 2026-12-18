import { normalizeText } from "@/services/database/record-fields";
import type { PlayerDirectoryStatus } from "@/types/players";

/** A departure date takes precedence over the textual status. */
export function normalizePlayerDirectoryStatus(
  value: string,
  leftAt?: string,
): PlayerDirectoryStatus {
  const status = normalizeText(value);

  if (
    leftAt ||
    ["baja", "dado de baja", "dado_de_baja", "inactivo", "inactive", "deleted"].includes(
      status,
    )
  ) {
    return "inactive";
  }

  return "active";
}
