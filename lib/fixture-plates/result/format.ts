import {
  STORY_HEIGHT,
  STORY_WIDTH,
  POST_HEIGHT,
  POST_WIDTH,
} from "@/lib/fixture-plates/dimensions";

const PHOTO_POST_WIDTH = 1080;

const PHOTO_POST_HEIGHT = 1080;

export const RESULT_PHOTO_BACKGROUND_SRC = "/brand/result-background-photo.jpg";

const SUPPORTED_RESULT_PHOTO_EXTENSIONS = [".jpeg", ".jpg", ".png", ".webp"];

const SUPPORTED_RESULT_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export type ResultShareFormat = "post" | "post-photo" | "story" | "story-photo";

export type PhotoResultShareFormat = Extract<
  ResultShareFormat,
  "post-photo" | "story-photo"
>;

export function getCanvasSize(format: ResultShareFormat) {
  if (format === "story" || format === "story-photo") {
    return { height: STORY_HEIGHT, width: STORY_WIDTH };
  }

  if (format === "post-photo") {
    return { height: PHOTO_POST_HEIGHT, width: PHOTO_POST_WIDTH };
  }

  return { height: POST_HEIGHT, width: POST_WIDTH };
}

export function getFormatDisplayName(format: ResultShareFormat) {
  const labels: Record<ResultShareFormat, string> = {
    post: "publicacion",
    "post-photo": "publicacion 2",
    story: "story",
    "story-photo": "story 2",
  };

  return labels[format];
}

export function getFormatFileLabel(format: ResultShareFormat) {
  const labels: Record<ResultShareFormat, string> = {
    post: "publicacion",
    "post-photo": "publicacion-2",
    story: "story",
    "story-photo": "story-2",
  };

  return labels[format];
}

export function isPhotoOverlayFormat(format: ResultShareFormat) {
  return format === "story-photo" || format === "post-photo";
}

export function isSupportedResultPhotoFile(file: File) {
  if (SUPPORTED_RESULT_PHOTO_TYPES.has(file.type)) {
    return true;
  }

  const fileName = file.name.toLowerCase();

  return SUPPORTED_RESULT_PHOTO_EXTENSIONS.some((extension) =>
    fileName.endsWith(extension),
  );
}
