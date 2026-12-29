import { PORTRAIT_TOP } from "@/lib/player-of-match/story/dimensions";
import { podiumName } from "@/lib/player-of-match/podium";
import { drawImageCover } from "@/lib/player-of-match/story/draw-image-cover";
import { display, drawCenteredText } from "@/lib/player-of-match/story/typography";

export function drawPortrait(
  ctx: CanvasRenderingContext2D,
  name: string,
  image: HTMLImageElement | undefined,
  x: number,
  featured: boolean,
) {
  if (image && !image.src.startsWith("data:image/jpeg")) {
    const height = Math.min(
      featured ? 1010 : 785,
      ((featured ? 875 : 672) * image.height) / image.width,
    );
    const width = (height * image.width) / image.height;
    ctx.drawImage(
      image,
      x - width / 2,
      featured ? PORTRAIT_TOP : PORTRAIT_TOP + 175,
      width,
      height,
    );
    return;
  }
  const size = featured ? 365 : 277;
  const y = featured ? PORTRAIT_TOP + 55 : PORTRAIT_TOP + 244;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = "#15477b";
  ctx.fill();
  ctx.strokeStyle = featured ? "#ffd362" : "#72d6ff";
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.clip();
  if (image) drawImageCover(ctx, image, x - size / 2, y, size, size);
  else
    drawCenteredText(ctx, podiumName(name).initials, x, y + size * 0.65, {
      font: display(size * 0.4),
      color: "white",
    });
  ctx.restore();
}
