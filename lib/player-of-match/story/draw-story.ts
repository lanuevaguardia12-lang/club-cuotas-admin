import { FIXTURE_BASELINE } from "@/lib/player-of-match/story/dimensions";
import type { PlayerOfMatchMatch } from "@/types/player-of-match";
import type { TeamProfile } from "@/types/teams";
import { APP_TEAM_NAME } from "@/lib/fixture/team";
import { getOrderedPodium } from "@/lib/player-of-match/podium";
import { storyFixture } from "@/lib/player-of-match/story/story-labels";
import {
  loadTeamCrestImage,
  drawTeamCrest,
} from "@/lib/player-of-match/story/team-crest";
import {
  loadImage,
  isSafeCanvasImageSource,
} from "@/lib/player-of-match/story/load-image";
import { drawBackground } from "@/lib/player-of-match/story/draw-background";
import { drawPodium } from "@/lib/player-of-match/story/draw-podium";
import { drawCenteredText, display } from "@/lib/player-of-match/story/typography";

export async function drawMvpStory(
  ctx: CanvasRenderingContext2D,
  match: PlayerOfMatchMatch,
  teams: TeamProfile[],
) {
  const slots = getOrderedPodium(match.results);
  const [logo, stadium, sponsors, photos] = await Promise.all([
    loadTeamCrestImage(teams, APP_TEAM_NAME),
    loadImage("/brand/estadio.webp").catch(() => undefined),
    loadImage("/brand/sponsors-placas.png"),
    Promise.all(
      slots.map((r) =>
        r?.photoDataUrl && isSafeCanvasImageSource(r.photoDataUrl)
          ? loadImage(r.photoDataUrl).catch(() => undefined)
          : undefined,
      ),
    ),
    document.fonts.load(display(120)),
  ]);
  drawBackground(ctx, stadium);
  drawTeamCrest(ctx, logo, 268, 107, 130, { framed: false });
  drawCenteredText(ctx, APP_TEAM_NAME.toUpperCase(), 615, 187, {
    font: "900 36px Arial, sans-serif",
    color: "white",
  });
  ctx.font = display(125);
  const first = "PODIO ",
    last = "DEL PARTIDO";
  const left = (1080 - ctx.measureText(first + last).width) / 2;
  ctx.fillStyle = "#ffd362";
  ctx.fillText(first, left, 393);
  ctx.fillStyle = "white";
  ctx.fillText(last, left + ctx.measureText(first).width, 393);
  drawCenteredText(ctx, storyFixture(match), 540, FIXTURE_BASELINE, {
    font: "bold 34px Arial, sans-serif",
    color: "#cee7ff",
    maxWidth: 980,
  });
  drawPodium(ctx, slots, photos);
  ctx.fillStyle = "#ffffff33";
  ctx.fillRect(89, 1620, 902, 2);
  ctx.drawImage(sponsors, 90, 1685, 900, 80);
}
