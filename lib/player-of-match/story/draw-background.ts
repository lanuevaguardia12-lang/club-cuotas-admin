import { STORY_WIDTH, STORY_HEIGHT } from "@/lib/player-of-match/story/dimensions";
import { drawImageCover } from "@/lib/player-of-match/story/draw-image-cover";

export function drawBackground(
  context: CanvasRenderingContext2D,
  stadium?: HTMLImageElement,
) {
  context.fillStyle = "#041b3c";
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  if (stadium) drawImageCover(context, stadium, 0, 0, STORY_WIDTH, STORY_HEIGHT);
  const glow = context.createRadialGradient(540, 880, 30, 540, 880, 870);
  glow.addColorStop(0, "#0358a530");
  glow.addColorStop(0.55, "#03285499");
  glow.addColorStop(1, "#041b3c");
  context.fillStyle = glow;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
}
