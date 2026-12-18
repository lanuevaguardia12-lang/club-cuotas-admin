import { type MvpStoryPalette } from "@/lib/player-of-match/story/palette";
import { drawImageCover } from "@/lib/player-of-match/story/draw-image-cover";
import { drawCenteredText } from "@/lib/player-of-match/story/typography";

export function drawCircularAvatar(
  context: CanvasRenderingContext2D,
  {
    borderColor,
    image,
    initials,
    palette,
    size,
    x,
    y,
  }: {
    borderColor: string;
    image?: HTMLImageElement;
    initials: string;
    palette: MvpStoryPalette;
    size: number;
    x: number;
    y: number;
  },
) {
  const radius = size / 2;

  context.save();
  context.shadowColor = palette.avatarShadow;
  context.shadowBlur = 28;
  context.fillStyle = palette.avatarFillStart;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.save();
  context.beginPath();
  context.arc(x, y, radius - 8, 0, Math.PI * 2);
  context.clip();

  if (image) {
    drawImageCover(context, image, x - radius + 8, y - radius + 8, size - 16, size - 16);
  } else {
    const gradient = context.createLinearGradient(
      x - radius,
      y - radius,
      x + radius,
      y + radius,
    );
    gradient.addColorStop(0, palette.avatarFillStart);
    gradient.addColorStop(1, palette.avatarFillEnd);
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, size, size);
    drawCenteredText(context, initials || "-", x, y + 18, {
      color: palette.avatarInitialColor,
      font: `900 ${Math.round(size * 0.28)}px Arial Black, sans-serif`,
    });
  }
  context.restore();

  context.save();
  context.strokeStyle = borderColor;
  context.lineWidth = 10;
  context.beginPath();
  context.arc(x, y, radius - 5, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}

export function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
