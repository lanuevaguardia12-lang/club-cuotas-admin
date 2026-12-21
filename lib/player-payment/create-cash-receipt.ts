import { formatPaymentAmount, paymentPeriodLabel } from "@/lib/player-payment/format";
import { type PayableQuota } from "@/types/player-payment";

/** Genera el recibo local para el pago en efectivo. */
export async function createCashReceipt(
  playerName: string,
  quotas: PayableQuota[],
  total: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 760;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo generar el recibo.");
  context.fillStyle = "#f4f7f5";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ffffff";
  context.fillRect(60, 60, 1080, 640);
  context.strokeStyle = "#dce7df";
  context.lineWidth = 3;
  context.strokeRect(60, 60, 1080, 640);
  context.fillStyle = "#16794b";
  context.fillRect(60, 60, 1080, 18);
  context.textAlign = "center";
  context.fillStyle = "#16794b";
  context.font = "700 54px Arial, sans-serif";
  context.fillText("RECIBO DE PAGO EN EFECTIVO", 600, 190);
  context.fillStyle = "#4b5563";
  context.font = "400 30px Arial, sans-serif";
  context.fillText("Pago de cuota registrado", 600, 250);
  context.textAlign = "left";
  context.fillStyle = "#6b7280";
  context.font = "700 23px Arial, sans-serif";
  context.fillText("JUGADOR", 130, 340);
  context.fillText("MES / PERÍODO", 130, 445);
  context.fillText("MONTO TOTAL", 130, 565);
  context.fillStyle = "#111827";
  context.font = "500 31px Arial, sans-serif";
  context.fillText(playerName, 130, 385, 940);
  context.font = "500 29px Arial, sans-serif";
  const periods = quotas.map((quota) => paymentPeriodLabel(quota.period));
  const periodLines =
    periods.length > 3
      ? [`${periods.length} cuotas`, `${periods[0]} a ${periods.at(-1)}`]
      : [periods.join(" · ")];
  periodLines.forEach((line, index) =>
    context.fillText(line, 130, 490 + index * 38, 940),
  );
  context.fillStyle = "#16794b";
  context.font = "700 43px Arial, sans-serif";
  context.fillText(formatPaymentAmount(total), 130, 625);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) =>
        value ? resolve(value) : reject(new Error("No se pudo generar el recibo.")),
      "image/png",
    ),
  );
  return new File([blob], "recibo-pago-efectivo.png", { type: "image/png" });
}
