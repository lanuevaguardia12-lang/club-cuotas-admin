import { readPublicHistory } from "@/services/database/public-history/read";
import { logServerError } from "@/lib/log-server-error";
import {
  readPublicFixture,
  readPublicDirectory,
} from "@/services/database/public-sports";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const part = new URL(request.url).searchParams.get("part");
  const headers = {
    "Access-Control-Allow-Origin": "*",
    // The directory carries editable portraits. Never serve an older copy after a photo change.
    "Cache-Control":
      part === "fixture" || part === "history"
        ? "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
        : "no-store",
  };
  try {
    if (part === "history") return Response.json(await readPublicHistory(), { headers });
    return Response.json(
      part === "fixture" ? await readPublicFixture() : await readPublicDirectory(),
      { headers },
    );
  } catch (error) {
    logServerError("public.sports_failed", error);
    return Response.json(
      { error: "Datos deportivos no disponibles." },
      {
        status: 503,
        headers: { ...headers, "Cache-Control": "no-store" },
      },
    );
  }
}
