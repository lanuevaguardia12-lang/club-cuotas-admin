import { type PayableQuota, type PaymentReceiptRecord } from "@/types/player-payment";

export function assertReceiptReplay(
  record: PaymentReceiptRecord,
  userId: string,
  input: { expectedQuotas: PayableQuota[]; sha256: string; secondSha256?: string },
) {
  const sort = (items: PayableQuota[]) =>
    [...items].sort((a, b) => a.period.localeCompare(b.period));
  const previous = sort(record.quotas);
  const expected = sort(input.expectedQuotas);
  if (
    record.userId !== userId ||
    [record.sha256, record.secondReceipt?.sha256].sort().join(",") !==
      [input.sha256, input.secondSha256].sort().join(",") ||
    previous.length !== expected.length ||
    previous.some(
      (quota, i) =>
        quota.period !== expected[i].period ||
        quota.amountCents !== expected[i].amountCents,
    )
  )
    throw new Error("Esta solicitud de pago ya fue utilizada con otros datos.");
}
