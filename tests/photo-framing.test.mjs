import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const { load } = createRuntime();
const { photoRect } = load("lib/resize-profile-photo.ts");
const { originalFraming, savedFraming, centered } = load("lib/players/photo-framing.ts");
function webp(width, height) {
  const bytes = Buffer.alloc(30);
  bytes.write("VP8X", 12);
  bytes.writeUIntLE(width - 1, 24, 3);
  bytes.writeUIntLE(height - 1, 27, 3);
  return "data:image/webp;base64," + bytes.toString("base64");
}
test("Las tomas de distinta distancia alinean los ojos al centro y al 25% de altura", () => {
  for (const [name, w, h, x, y] of [
    ["Ezequiel garcia", 1683, 2215, 0.5165, 0.2076],
    ["Juan ignacio rodriguez", 1378, 2251, 0.5293, 0.2508],
    ["Bautista Toledo", 1390, 2151, 0.4941, 0.2234],
  ]) {
    const frame = originalFraming(name + ".heic", w, h);
    const rect = photoRect(w, h, frame);
    assert.ok(Math.abs(rect.left + rect.w * x - 0.5) < 0.001);
    assert.ok(Math.abs(rect.top + rect.h * y - 0.25) < 0.001);
  }
  assert.deepEqual(originalFraming("Ezequiel garcia.heic", 300, 400), centered);
});
test("Las fotos ya ajustadas no se vuelven a recortar", () => {
  assert.equal(savedFraming("Ezequiel García", webp(334, 384)).zoom, 1.523);
  assert.deepEqual(savedFraming("Ezequiel García", webp(384, 384)), centered);
  assert.deepEqual(savedFraming("Otro jugador", webp(334, 384)), centered);
  assert.deepEqual(savedFraming("Ezequiel García", "data:image/webp;base64,?"), centered);
  const rect = photoRect(400, 400, centered);
  assert.equal(rect.left, 0);
  assert.equal(rect.top, 0);
  assert.equal(rect.w, 1);
});
test("Arrastrar al extremo sigue dejando visible la foto", () => {
  const rect = photoRect(400, 600, { zoom: 2, x: -20, y: 20 });
  assert.ok(rect.left + rect.w >= 0.25 && rect.top <= 0.75);
});
