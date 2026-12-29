import "server-only";
import { join } from "node:path";
import { createCanvas, GlobalFonts, loadImage } from "@napi-rs/canvas";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import { STORY_HEIGHT, STORY_WIDTH } from "@/lib/player-of-match/story/dimensions";
import { storyFixture } from "@/lib/player-of-match/story/story-labels";
import { getOrderedPodium } from "@/lib/player-of-match/podium";
import { drawRankingBand } from "@/lib/player-of-match/story/ranking-band";

const font = "ClubAnton";
const navy = "#041b3c";

/** Only the authenticated admin route can request this design. Assets are local. */
export async function renderRankingStory(match: PlayerOfMatchMatch) {
  if (
    !GlobalFonts.has(font) &&
    !GlobalFonts.registerFromPath(join(process.cwd(), "app/fonts/anton.woff2"), font)
  )
    throw new Error("No se pudo cargar Anton");
  const canvas = createCanvas(STORY_WIDTH, STORY_HEIGHT);
  const ctx = canvas.getContext("2d");
  const [crest, sponsors] = await Promise.all([
    loadImage(join(process.cwd(), "public/brand/escudo-la-nueva-guardia.png")),
    loadImage(join(process.cwd(), "public/brand/sponsors-placas.png")),
  ]);
  ctx.fillStyle = "#edf4fb";
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);
  ctx.drawImage(crest, 340, 115, 110, 100);
  ctx.fillStyle = navy;
  ctx.font = "40px " + font;
  ctx.fillText("LA NUEVA GUARDIA", 470, 184);
  ctx.font = "124px " + font;
  const parts = ["LOS ", "TRES", " MEJORES"];
  let x = (STORY_WIDTH - ctx.measureText(parts.join("")).width) / 2;
  for (const text of parts) {
    ctx.fillStyle = text === "TRES" ? "#0075ca" : navy;
    ctx.fillText(text, x, 381);
    x += ctx.measureText(text).width;
  }
  ctx.fillStyle = navy;
  ctx.font = "35px " + font;
  ctx.textAlign = "center";
  ctx.fillText(storyFixture(match), 540, 469, 966);
  ctx.textAlign = "left";
  const slots = getOrderedPodium(match.results);
  for (const [i, player] of slots.entries()) await drawRankingBand(ctx, i, player);
  ctx.drawImage(sponsors, 90, 1730, 900, 80);
  return canvas.encode("png");
}
