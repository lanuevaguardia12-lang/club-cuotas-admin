export const STORY_WIDTH = 1080;

export const STORY_HEIGHT = 1920;

export const POST_WIDTH = 1080;

export const POST_HEIGHT = 1350;

export const BRAND_LOGO_SRC = "/brand/escudo-la-nueva-guardia.png";

export type PlateFormat = "story" | "post";
export function plateSize(format: PlateFormat) {
  return format === "story"
    ? { width: STORY_WIDTH, height: STORY_HEIGHT }
    : { width: POST_WIDTH, height: POST_HEIGHT };
}
