import { MAX_PROFILE_PHOTO_DATA_URL_LENGTH } from "@/lib/profile-photo";

/** Preserve the portrait aspect ratio and alpha within the existing data URL limit. */
export async function resizeProfilePhoto(file: File) {
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas no disponible.");

    for (const size of [512, 384, 256, 192, 128]) {
      const scale = Math.min(1, size / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const photo = canvas.toDataURL("image/webp", 0.84);
      if (
        photo.length <= MAX_PROFILE_PHOTO_DATA_URL_LENGTH &&
        photo.startsWith("data:image/")
      )
        return photo;
    }
    throw new Error("La foto es demasiado grande.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
