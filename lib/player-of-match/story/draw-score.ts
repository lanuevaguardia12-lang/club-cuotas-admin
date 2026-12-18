import { type MvpStoryPalette } from "@/lib/player-of-match/story/palette";
import { drawCenteredText } from "@/lib/player-of-match/story/typography";
import { roundedRect } from "@/lib/player-of-match/story/rounded-rect";

export function drawScorePill(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  palette: MvpStoryPalette,
) {
  context.save();
  context.font = "800 27px Arial, sans-serif";
  const metrics = context.measureText(label);
  const width = Math.max(metrics.width + 44, 170);
  const height = 50;

  context.fillStyle = palette.scoreBackground;
  context.strokeStyle = palette.scoreStroke;
  context.lineWidth = 2;
  roundedRect(context, x - width / 2, y - height / 2, width, height, 25);
  context.fill();
  context.stroke();
  drawCenteredText(context, label, x, y + 9, {
    color: palette.scoreTextColor,
    font: "800 27px Arial, sans-serif",
  });
  context.restore();
}
