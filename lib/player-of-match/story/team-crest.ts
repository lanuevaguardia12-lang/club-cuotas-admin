import { drawFittedCrestImage } from "@/lib/crest-canvas";
import { getTeamCrestDataUrl, getTeamCrestFit } from "@/lib/team-profiles";
import { type TeamCrestFit, type TeamProfile } from "@/types/teams";
import { BRAND_LOGO_SRC } from "@/lib/player-of-match/story/dimensions";
import { drawCenteredText } from "@/lib/player-of-match/story/typography";
import { loadImage } from "@/lib/player-of-match/story/load-image";

interface LoadedTeamCrest {
  fit: TeamCrestFit;
  image?: HTMLImageElement;
  initials: string;
}

export async function loadTeamCrestImage(
  teamProfiles: TeamProfile[],
  teamName: string,
): Promise<LoadedTeamCrest> {
  const fit = getTeamCrestFit(teamProfiles, teamName);
  const image = await loadImage(
    getTeamCrestDataUrl(teamProfiles, teamName) || BRAND_LOGO_SRC,
  ).catch(() => undefined);

  return {
    fit,
    image,
    initials: "LNG",
  };
}

export function drawTeamCrest(
  context: CanvasRenderingContext2D,
  crest: LoadedTeamCrest,
  x: number,
  y: number,
  size: number,
  options: { framed?: boolean } = {},
) {
  const framed = options.framed ?? true;
  const centerX = x + size / 2;
  const centerY = y + size / 2;

  if (framed) {
    context.save();
    context.shadowBlur = 18;
    context.shadowColor = "rgba(0,0,0,0.28)";
    context.fillStyle = "rgba(255,255,255,0.94)";
    context.beginPath();
    context.arc(centerX, centerY, size / 2, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  context.save();
  context.beginPath();
  context.arc(centerX, centerY, size / 2 - (framed ? 4 : 0), 0, Math.PI * 2);
  context.clip();

  if (crest.image) {
    const inset = framed ? size * 0.04 : 0;
    drawFittedCrestImage(
      context,
      crest.image,
      x + inset,
      y + inset,
      size - inset * 2,
      size - inset * 2,
      crest.fit,
    );
  } else {
    const gradient = context.createLinearGradient(x, y, x + size, y + size);
    gradient.addColorStop(0, "#eaf6ff");
    gradient.addColorStop(1, "#b7d7ff");
    context.fillStyle = gradient;
    context.fillRect(x, y, size, size);
    drawCenteredText(context, crest.initials, centerX, centerY + size * 0.13, {
      color: "#013b8f",
      font: `900 ${Math.round(size * 0.28)}px Arial Black, sans-serif`,
      maxWidth: size * 0.7,
    });
  }

  context.restore();

  if (framed) {
    context.save();
    context.strokeStyle = "rgba(255,255,255,0.84)";
    context.lineWidth = 5;
    context.beginPath();
    context.arc(centerX, centerY, size / 2 - 2.5, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }
}
