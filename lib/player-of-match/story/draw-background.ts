import { type MvpStoryPalette } from "@/lib/player-of-match/story/palette";
import { STORY_WIDTH, STORY_HEIGHT } from "@/lib/player-of-match/story/dimensions";
import { roundedRect } from "@/lib/player-of-match/story/rounded-rect";

export function drawBackground(
  context: CanvasRenderingContext2D,
  palette: MvpStoryPalette,
) {
  const gradient = context.createLinearGradient(0, 0, 0, STORY_HEIGHT);
  gradient.addColorStop(0, palette.backgroundStart);
  gradient.addColorStop(0.38, palette.backgroundMiddle);
  gradient.addColorStop(1, palette.backgroundEnd);
  context.fillStyle = gradient;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  const glow = context.createRadialGradient(540, 330, 20, 540, 330, 560);
  glow.addColorStop(0, palette.topGlow);
  glow.addColorStop(1, "rgba(0,148,220,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  const lowerGlow = context.createRadialGradient(540, 1370, 80, 540, 1370, 640);
  lowerGlow.addColorStop(0, palette.lowerGlow);
  lowerGlow.addColorStop(1, "rgba(102,220,255,0)");
  context.fillStyle = lowerGlow;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  context.save();
  context.strokeStyle = palette.stripeStroke;
  context.lineWidth = 2;
  for (let x = -STORY_HEIGHT; x < STORY_WIDTH; x += 90) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + STORY_HEIGHT * 0.6, STORY_HEIGHT);
    context.stroke();
  }
  context.restore();

  context.save();
  context.strokeStyle = palette.frameStroke;
  context.lineWidth = 3;
  roundedRect(context, 42, 42, STORY_WIDTH - 84, STORY_HEIGHT - 84, 44);
  context.stroke();
  context.restore();
}
