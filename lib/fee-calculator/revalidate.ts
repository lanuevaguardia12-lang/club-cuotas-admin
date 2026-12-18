import "server-only";
import { revalidatePath } from "next/cache";

/** Refresca las vistas de cuotas y, para cambios de costos o beneficios, también la caja. */
export function revalidateFees(scope: "fees" | "finance") {
  revalidatePath("/players/[playerId]", "page");
  revalidatePath("/fee-calculator");
  revalidatePath("/mi-cuota");
  revalidatePath("/notifications");
  if (scope === "finance") {
    revalidatePath("/cash-flow");
    revalidatePath("/");
  }
}
