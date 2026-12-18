import { type PlayerOfMatchMatch } from "@/types/player-of-match";
import { type TeamProfile } from "@/types/teams";
import { STORY_WIDTH, STORY_HEIGHT } from "@/lib/player-of-match/story/dimensions";
import { drawMvpStory } from "@/lib/player-of-match/story/draw-story";

export async function createMvpStoryBlob(
  match: PlayerOfMatchMatch,
  teamProfiles: TeamProfile[],
) {
  const canvas = document.createElement("canvas");
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Tu navegador no pudo preparar la imagen.");
  }

  await drawMvpStory(context, match, teamProfiles);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error("No se pudo exportar la imagen."));
      }
    }, "image/png");
  });
}
