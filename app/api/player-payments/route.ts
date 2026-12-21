import { getCurrentUser } from "@/lib/auth/session";
import { limitedPaymentForm } from "@/lib/payment-upload";
import { playerPaymentSchema } from "@/lib/player-payment";
import {
  type PaymentReceiptRecord,
  type PaymentConfirmation,
} from "@/types/player-payment";
import { processPayment } from "@/services/player-payment/process-payment";
import { refreshPaymentPages } from "@/services/player-payment/refresh-payment-pages";
import { paymentErrorResponse } from "@/services/player-payment/payment-error-response";

export const runtime = "nodejs";
export const maxDuration = 120;
function success(record: PaymentReceiptRecord) {
  return Response.json(
    {
      id: record.id,
      totalCents: record.totalCents,
      periods: record.quotas.map((q) => q.period),
      hasSecondReceipt: Boolean(record.secondReceipt),
      receiptUrl: `/api/payment-receipts/${record.id}`,
    } satisfies PaymentConfirmation,
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "player")
    return Response.json({ error: "No autorizado." }, { status: 403 });
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return Response.json({ error: "Origen inválido." }, { status: 403 });
  try {
    const form = await limitedPaymentForm(request);
    const payload = playerPaymentSchema.safeParse(
      JSON.parse(String(form.get("payload") ?? "null")),
    );
    if (!payload.success)
      return Response.json(
        { error: payload.error.issues[0]?.message ?? "Seleccioná las cuotas." },
        { status: 400 },
      );
    const record = await processPayment(user, payload.data, form);
    refreshPaymentPages();
    return success(record);
  } catch (error) {
    return paymentErrorResponse(error);
  }
}
