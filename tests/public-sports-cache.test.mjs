import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

test("No reutiliza fotos del directorio y conserva la caché de partidos e historial", async () => {
  const { GET } = createRuntime({
    mocks: {
      "@/services/database/public-sports": {
        readPublicFixture: async () => ({}),
        readPublicDirectory: async () => ({}),
      },
      "@/services/database/public-history/read": { readPublicHistory: async () => ({}) },
    },
  }).load("app/api/public/sports/route.ts");
  for (const part of ["", "directory", "fixture", "history"]) {
    const response = await GET(
      new Request("https://club.local/api/public/sports" + (part ? "?part=" + part : "")),
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), "*");
    assert.match(
      response.headers.get("Cache-Control"),
      part === "fixture" || part === "history" ? /s-maxage=300/ : /^no-store$/,
    );
  }
});
