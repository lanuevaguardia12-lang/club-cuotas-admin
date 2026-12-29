import { sportsPortrait } from "@/lib/players/sports-portrait";
import type { PlayerRecord } from "@/types/players";
import type { AccountProfileRecord } from "@/services/database/records/accounts/profile";
import {
  normalizeClubPlayerName,
  createClubPlayerId,
} from "@/services/database/players/identity";

/** Prefer the directory photo, falling back to an account linked by name or ID. */
export function buildPlayerPhotoMap(
  playerNames: string[],
  accountProfiles: AccountProfileRecord[],
  players: PlayerRecord[] = [],
) {
  const playerKeys = new Set(playerNames.map(normalizeClubPlayerName).filter(Boolean));
  const photos = new Map<string, string>();

  players.forEach((player) => {
    if (!player.profilePhotoDataUrl) {
      return;
    }

    const photo = sportsPortrait(player.id, player.profilePhotoDataUrl);
    const candidates = buildProfilePhotoCandidates([
      player.name,
      player.id,
      createClubPlayerId(player.name),
    ]);

    candidates.forEach((candidate) => {
      if (playerKeys.has(candidate) && !photos.has(candidate)) {
        photos.set(candidate, photo);
      }
    });
  });

  accountProfiles.forEach((profile) => {
    if (!profile.profilePhotoDataUrl) {
      return;
    }

    const photo = sportsPortrait(profile.userId, profile.profilePhotoDataUrl);
    const candidates = buildProfilePhotoCandidates([
      profile.name,
      profile.userId,
      profile.username,
      createClubPlayerId(profile.name),
      createClubPlayerId(profile.userId),
      createClubPlayerId(profile.username),
    ]);

    candidates.forEach((candidate) => {
      if (playerKeys.has(candidate) && !photos.has(candidate)) {
        photos.set(candidate, photo);
      }
    });
  });

  return photos;
}

function buildProfilePhotoCandidates(values: string[]) {
  return values.flatMap((value) => [
    normalizeClubPlayerName(value),
    normalizeClubPlayerName(value.replace(/[-_]+/g, " ")),
  ]);
}
