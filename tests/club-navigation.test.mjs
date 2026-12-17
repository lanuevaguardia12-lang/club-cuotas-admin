import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const { getVisibleNavigationItems, orderMobileNavigationItems, isActivePath } =
  createRuntime().load("utils/navigation.ts");
test("El menú móvil conserva los accesos y permisos de cada rol sin repetir destinos", () => {
  for (const role of ["player", "coach", "fan", "treasurer", "admin"]) {
    const allowed = getVisibleNavigationItems({ role });
    const mobile = orderMobileNavigationItems(allowed).map((item) => item.href);
    assert.deepEqual([...mobile].sort(), allowed.map((item) => item.href).sort());
    assert.equal(new Set(mobile).size, mobile.length);
    assert.equal(mobile[2], "/");
    if (role === "player")
      assert.deepEqual(mobile, [
        "/account",
        "/mi-cuota",
        "/",
        "/player-of-match",
        "/fixture",
      ]);
    for (const link of mobile)
      assert.deepEqual(
        mobile.filter((href) => isActivePath(link, href)),
        [link],
      );
  }
});
test("La navegación marca la sección activa al entrar en una subpágina", () => {
  assert.ok(isActivePath("/players/16", "/players"));
  assert.ok(isActivePath("/pagar-cuota", "/mi-cuota"));
  assert.ok(isActivePath("/match-attendance", "/fixture"));
  assert.ok(!isActivePath("/players", "/"));
  assert.ok(!isActivePath("/players-extra", "/players"));
});
