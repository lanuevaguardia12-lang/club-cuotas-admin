import { type SharePlatePalette } from "@/lib/fixture-plates/convocation/palette";
import { roundedRect } from "@/lib/fixture-plates/shapes";

export function drawBackground(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  palette: SharePlatePalette,
) {
  const gradient = context.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, palette.backgroundStart);
  gradient.addColorStop(0.42, palette.backgroundMiddle);
  gradient.addColorStop(1, palette.backgroundEnd);
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(width / 2, 260, 20, width / 2, 260, 660);
  glow.addColorStop(0, palette.topGlow);
  glow.addColorStop(1, "rgba(0,148,220,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  context.save();
  context.strokeStyle = palette.stripeStroke;
  context.lineWidth = 2;
  for (let lineX = -height; lineX < width; lineX += 88) {
    context.beginPath();
    context.moveTo(lineX, 0);
    context.lineTo(lineX + height * 0.6, height);
    context.stroke();
  }
  context.restore();

  context.save();
  context.strokeStyle = palette.frameStroke;
  context.lineWidth = 3;
  roundedRect(context, 42, 42, width - 84, height - 84, 44);
  context.stroke();
  context.restore();
}
