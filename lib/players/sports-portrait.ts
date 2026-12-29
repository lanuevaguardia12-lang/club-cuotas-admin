import "server-only";
import { createHash } from "node:crypto";

// This cutout preserves the original roster photo without its white background.
// Match the original image exactly so a replacement (including a JPEG) always wins.
const portraits = [
  {
    playerId: "roman-cetrangolo",
    legacyDigest: "da2994d6a026aeae326d989efe6bdbac1c4a0d8e5907035fde70967c8a7513fd",
    path: "/brand/plantel/roman-cetrangolo.png",
  },
];

export function sportsPortrait(playerId: string, photo: string) {
  if (!photo.startsWith("data:image/jpeg;base64,")) return photo;
  const asset = portraits.find((entry) => entry.playerId === playerId);
  if (!asset) return photo;
  const digest = createHash("sha256")
    .update(Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64"))
    .digest("hex");
  return digest === asset.legacyDigest ? asset.path : photo;
}

// Server-side PNG exports may only read bundled, explicitly registered assets.
export function bundledPortrait(source: string) {
  return portraits.find((entry) => entry.path === source)?.path;
}
