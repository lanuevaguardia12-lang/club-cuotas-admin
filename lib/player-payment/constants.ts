export const RECEIPT_BUCKET = "club-payment-receipts";
export const MAX_TRANSFER_RECEIPTS = 2;
export const MAX_RECEIPT_BYTES = 4 * 1024 * 1024;
export const RECEIPT_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
