import "server-only";
import { join } from "node:path";
import { bundledPortrait } from "@/lib/players/sports-portrait";
import { loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { podiumName } from "@/lib/player-of-match/podium";
import type { PlayerOfMatchResult } from "@/types/player-of-match";

/** Never let the native decoder resolve a URL or path supplied by a player. */
async function portrait(source?: string) {
  if (!source) return;
  const asset = bundledPortrait(source);
  if (asset)
    return loadImage(join(process.cwd(), "public", asset)).catch(() => undefined);
  if (!/^data:image\/(png|webp|jpeg);base64,/i.test(source)) return;
  return loadImage(Buffer.from(source.slice(source.indexOf(",") + 1), "base64")).catch(
    () => undefined,
  );
}

export async function drawRankingBand(
  ctx: SKRSContext2D,
  index: number,
  player?: PlayerOfMatchResult,
) {
  const y = [533, 953, 1301][index];
  const height = index === 0 ? 411 : 339;
  const color = index === 1 ? "#ffffff" : "#041b3c";
  const image = await portrait(player?.photoDataUrl);
  const { surname, given, initials } = podiumName(player?.playerName ?? "");
  ctx.save();
  ctx.translate(0, y);
  ctx.beginPath();
  ctx.moveTo(0, 38);
  ctx.lineTo(1080, -38);
  ctx.lineTo(1080, height - 38);
  ctx.lineTo(0, height + 38);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = ["#ffd362", "#041b3c", "#a4e2ff"][index];
  ctx.fillRect(0, -38, 1080, height + 76);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.18;
  ctx.font = (index ? 280 : 326) + "px ClubAnton";
  ctx.fillText("0" + (index + 1), 20, height - 40);
  ctx.globalAlpha = 1;
  if (image && !player?.photoDataUrl?.startsWith("data:image/jpeg")) {
    const h = Math.min(height * 1.6, (500 * image.height) / image.width);
    const w = (h * image.width) / image.height;
    ctx.drawImage(image, 333 - w / 2, 0, w, h);
  } else if (player) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(330, height / 2, 135, 0, Math.PI * 2);
    ctx.clip();
    if (image) {
      const side = Math.min(image.width, image.height);
      ctx.drawImage(
        image,
        (image.width - side) / 2,
        (image.height - side) / 2,
        side,
        side,
        195,
        height / 2 - 135,
        270,
        270,
      );
    } else {
      ctx.font = "120px ClubAnton";
      ctx.textAlign = "center";
      ctx.fillText(initials, 330, height / 2 + 51);
    }
    ctx.restore();
  }
  const center = height / 2;
  ctx.font = "36px ClubAnton";
  ctx.fillText(
    ((index ? "" : "MVP · ") + given).toLocaleUpperCase("es-AR"),
    584,
    center - 77,
    448,
  );
  ctx.font = (index ? 110 : 130) + "px ClubAnton";
  ctx.fillText(surname.toLocaleUpperCase("es-AR"), 584, center + 55, 448);
  ctx.font = "38px ClubAnton";
  if (player)
    ctx.fillText(
      player.points +
        " pts · " +
        player.votes +
        (player.votes === 1 ? " voto" : " votos"),
      584,
      center + 118,
      448,
    );
  ctx.restore();
}
