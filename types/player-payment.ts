export interface PayableQuota {
  period: string;
  amountCents: number;
}
export interface PlayerPaymentData {
  playerId: string;
  playerName: string;
  quotas: PayableQuota[];
  totalDebtCents: number;
  undefinedPeriods: string[];
}
export interface PlayerAccountStatement {
  totalChargedCents: number;
  totalPaidCents: number;
  balanceCents: number;
  periods: Array<{
    period: string;
    amountCents: number;
    paid: boolean;
    paidAt: string;
  }>;
}
export interface ReceiptFile {
  objectPath: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  sha256: string;
}
export interface PaymentReceiptRecord extends ReceiptFile {
  secondReceipt?: ReceiptFile;
  paymentMethod?: PaymentMethod;
  transferAmountCents?: number;
  id: string;
  userId: string;
  playerId: string;
  playerName: string;
  totalCents: number;
  createdAt: string;
  bucket: string;
  quotas: PayableQuota[];
}
export interface RegisterPlayerPaymentInput {
  id: string;
  expectedQuotas: PayableQuota[];
  receipt: Pick<
    PaymentReceiptRecord,
    | "secondReceipt"
    | "bucket"
    | "objectPath"
    | "fileName"
    | "mimeType"
    | "fileSize"
    | "sha256"
    | "transferAmountCents"
    | "paymentMethod"
  >;
}

export type PaymentMethod = "transferencia" | "efectivo";
export interface PaymentConfirmation {
  id: string;
  totalCents: number;
  receiptUrl: string;
  hasSecondReceipt: boolean;
  periods: string[];
}
