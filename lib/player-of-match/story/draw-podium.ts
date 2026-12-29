import type { PlayerOfMatchResult } from "@/types/player-of-match";
import { podiumName } from "@/lib/player-of-match/podium";
import { drawPortrait } from "@/lib/player-of-match/story/draw-avatar";
import { display, drawCenteredText } from "@/lib/player-of-match/story/typography";

export function drawPodium(
  ctx: CanvasRenderingContext2D,
  slots: (PlayerOfMatchResult | undefined)[],
  photos: (HTMLImageElement | undefined)[],
) {
  const centers = [540, 185, 895];
  for (const i of [1, 2, 0]) {
    const player = slots[i];
    if (player) drawPortrait(ctx, player.playerName, photos[i], centers[i], i === 0);
  }
  const shade = ctx.createLinearGradient(0, 930, 0, 1460);
  shade.addColorStop(0, "#041b3c00");
  shade.addColorStop(0.66, "#041b3cd9");
  shade.addColorStop(1, "#041b3c");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 930, 1080, 990);
  slots.forEach((player, i) => {
    const featured = i === 0;
    const x = centers[i],
      y = featured ? 1260 : 1335;
    const surname = podiumName(player?.playerName ?? "").surname;
    drawCenteredText(ctx, featured ? "MVP" : i + 1 + "º", x, y, {
      font: "900 48px Arial, sans-serif",
      color: featured ? "#ffd362" : "#72d6ff",
    });
    drawCenteredText(
      ctx,
      surname.toLocaleUpperCase("es-AR"),
      x,
      y + (featured ? 139 : 110),
      {
        font: display(featured ? 110 : 84),
        maxWidth: featured ? 370 : 305,
        color: featured ? "#ffd362" : "white",
      },
    );
    drawCenteredText(
      ctx,
      player ? player.points + " pts" : "—",
      x,
      y + (featured ? 214 : 184),
      { font: "bold 48px Arial, sans-serif", color: "white" },
    );
  });
}
