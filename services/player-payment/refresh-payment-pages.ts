import { revalidatePath } from "next/cache";
import { logServerError } from "@/lib/log-server-error";

/** Un error de caché no debe hacer que el jugador vuelva a pagar. */
export function refreshPaymentPages() {
  for (const page of [
    "/",
    "/mi-cuota",
    "/pagar-cuota",
    "/players",
    "/payments",
    "/cash-flow",
  ]) {
    try {
      revalidatePath(page);
    } catch (error) {
      logServerError("player-payment.refresh_failed", error);
    }
  }
}
