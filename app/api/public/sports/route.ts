import {
  readPublicFixture,
  readPublicDirectory,
} from "@/services/database/public-sports";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
  };
  try {
    const fixture = new URL(request.url).searchParams.get("part") === "fixture";
    return Response.json(
      fixture ? await readPublicFixture() : await readPublicDirectory(),
      { headers },
    );
  } catch {
    return Response.json(
      { error: "Datos deportivos no disponibles." },
      {
        status: 503,
        headers: { ...headers, "Cache-Control": "no-store" },
      },
    );
  }
}
