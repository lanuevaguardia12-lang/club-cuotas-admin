import { getCurrentUser } from "@/lib/auth/session";
import { hasPermission } from "@/lib/auth/roles";
import { logServerError } from "@/lib/log-server-error";
import { hasPodium } from "@/lib/player-of-match/podium";
import { renderRankingStory } from "@/lib/player-of-match/story/ranking-server";
import { getDataService } from "@/services/data-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  if (user.role !== "admin" || !hasPermission(user, "player-of-match:manage"))
    return new Response(null, { status: 403 });
  const matchId = new URL(request.url).searchParams.get("matchId");
  if (!matchId) return new Response(null, { status: 400 });
  try {
    const data = await getDataService().getPlayerOfMatchData(user.id, user.playerId);
    const match = data.matches.find((item) => item.id === matchId);
    if (!match) return new Response(null, { status: 404 });
    if (!hasPodium(match)) return new Response(null, { status: 409 });
    const image = await renderRankingStory(match);
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "private, no-store",
        "Content-Disposition": 'attachment; filename="ranking-mvp.png"',
      },
    });
  } catch (error) {
    logServerError("mvp.ranking_story_failed", error);
    return new Response(null, { status: 500 });
  }
}
