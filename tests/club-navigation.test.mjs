import test from "node:test";
import assert from "node:assert/strict";
import { createRuntime } from "./runtime.mjs";

const {
  getSidebarNavigationItems,
  getVisibleNavigationItems,
  orderMobileNavigationItems,
  isActivePath,
} = createRuntime().load("utils/navigation.ts");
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

test("El lateral abre el museo y el plantel dentro de la app para todos los roles y conserva las rutas privadas", () => {
  for (const role of ["player", "coach", "fan", "treasurer", "admin"]) {
    const user = { role };
    const items = getSidebarNavigationItems(user);
    const internal = getVisibleNavigationItems(user);
    assert.equal(new Set(items.map((item) => item.href)).size, items.length);
    assert.deepEqual(
      items
        .filter((item) => !["/plantel", "/museo"].includes(item.href))
        .map((item) => item.href),
      internal.flatMap(({ href }) =>
        href === "/account" ? [href, "/account?section=personal"] : [href],
      ),
    );
    assert.deepEqual(
      items
        .filter((item) => ["/plantel", "/museo"].includes(item.href))
        .map(({ label, href }) => [label, href]),
      [
        ["Museo virtual", "/museo"],
        ["Plantel", "/plantel"],
      ],
    );
    assert.equal(items.filter((item) => item.label === "Plantel").length, 1);
    assert.ok(items.every((item) => item.href.startsWith("/")));
    for (const path of ["/museo", "/plantel"]) {
      assert.deepEqual(
        items.filter(({ href }) => isActivePath(path, href)).map(({ href }) => href),
        [path],
      );
      assert.ok(!internal.some(({ href }) => href === path));
    }
  }
});
