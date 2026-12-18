export const MAX_PROFILE_PHOTO_DATA_URL_LENGTH = 45000;

export const PROFILE_PHOTO_DATA_URL_PATTERN = /^data:image\/(png|jpeg|webp);base64,/;

/** Discard invalid or oversized photos from persisted records. */
export function sanitizeProfilePhotoDataUrl(value?: string) {
  const dataUrl = value?.trim() ?? "";

  if (!dataUrl) {
    return "";
  }

  if (dataUrl.length > MAX_PROFILE_PHOTO_DATA_URL_LENGTH) {
    return "";
  }

  if (!PROFILE_PHOTO_DATA_URL_PATTERN.test(dataUrl)) {
    return "";
  }

  return dataUrl;
}
