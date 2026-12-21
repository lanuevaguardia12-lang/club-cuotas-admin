import { type SharePlatePalette } from "@/lib/fixture-plates/result/palette";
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

  const glow = context.createRadialGradient(width / 2, 250, 20, width / 2, 250, 620);
  glow.addColorStop(0, palette.topGlow);
  glow.addColorStop(1, "rgba(0,148,220,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  const lowerGlow = context.createRadialGradient(
    width / 2,
    height * 0.68,
    80,
    width / 2,
    height * 0.68,
    650,
  );
  lowerGlow.addColorStop(0, palette.lowerGlow);
  lowerGlow.addColorStop(1, "rgba(102,220,255,0)");
  context.fillStyle = lowerGlow;
  context.fillRect(0, 0, width, height);

  context.save();
  context.strokeStyle = palette.stripeStroke;
  context.lineWidth = 2;
  for (let x = -height; x < width; x += 88) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + height * 0.6, height);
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
