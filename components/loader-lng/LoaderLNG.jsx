"use client";
/**
 * LoaderLNG — pantalla de carga mobile de La Nueva Guardia.
 * El muñeco hace cabecitas mirando la pelota mientras la barra avanza.
 * Cuando `done` pasa a true: barra al 100 %, último cabezazo, sonrisa, fade y onFinish().
 *
 * Props
 *  - progress?: number 0..1   Progreso real. Si no lo pasás, simula uno que se frena en ~92 %.
 *  - done?: boolean            true cuando la pantalla ya está lista.
 *  - onFinish?: () => void     Se llama al terminar el fade (ahí lo desmontás).
 *  - label?: string            Texto de la barra (default "Cargando").
 *  - fullscreen?: boolean      true = position fixed sobre toda la pantalla (default).
 *
 * Sin dependencias: solo React. La animación corre en requestAnimationFrame
 * sobre el SVG (no re-renderiza React por frame).
 */
import { useEffect, useRef } from "react";
import LNG_LOGO from "./lngLogo";

/* ---------- constantes ---------- */
const NS = "http://www.w3.org/2000/svg";
const D2R = Math.PI / 180;
const INK = "#141821",
  BLUE = "#1f56b0",
  SKY = "#6aaae6",
  FIRE = "#f39a1e";
const FONT =
  "var(--font-baloo), 'Arial Rounded MT Bold', 'Trebuchet MS', system-ui, sans-serif";
const VW = 360,
  VH = 640; // viewBox vertical (mobile)
const GROUND = 440,
  BALL_R = 20,
  BALL_H = 110;
const PERIOD = 0.48; // segundos por cabecita
const OFF = PERIOD / 2; // arranca con la pelota arriba
const FIN = 0.38,
  FADE = 0.18; // festejo final + fade
const TH = 40,
  SN = 38,
  UA = 30,
  FA = 28,
  FOOT0 = 157;
const SH = [
    [-60, 2],
    [60, 2],
  ],
  HIP = [
    [-24, 62],
    [24, 62],
  ];
const EX = 22,
  EY = -16,
  ERX = 11,
  ERY = 14;
let UID = 0;

/* ---------- utilidades ---------- */
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const EASE = {
  io: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  i: (u) => u * u * u,
  o: (u) => 1 - Math.pow(1 - u, 3),
};
const DEF = {
  x: 180,
  fy: GROUND,
  by: 0,
  rot: 0,
  sc: 0.9,
  sx: 1,
  sy: 1,
  lSh: 0,
  lEl: 0,
  rSh: 0,
  rEl: 0,
  lHip: 0,
  lKnee: 0,
  rHip: 0,
  rKnee: 0,
  brow: 0,
  lid: 0,
  mouth: 0,
  lookX: 0,
  lookY: 0,
  track: 0,
};
function timeline(keys) {
  const f = [];
  let p = { ...DEF };
  for (const k of keys) {
    p = { ...p, e: "io", ...k };
    f.push(p);
  }
  return (t) => {
    if (t <= f[0].t) return { ...f[0] };
    for (let i = 1; i < f.length; i++) {
      const b = f[i];
      if (t <= b.t) {
        const a = f[i - 1],
          u = EASE[b.e]((t - a.t) / (b.t - a.t)),
          o = {};
        for (const k in b) o[k] = typeof b[k] === "number" ? lerp(a[k], b[k], u) : b[k];
        return o;
      }
    }
    return { ...f[f.length - 1] };
  };
}
const dir = (a) => {
  const r = a * D2R;
  return [-Math.sin(r), Math.cos(r)];
};
function chain(b, a1, a2, L1, L2) {
  const d1 = dir(a1),
    p1 = [b[0] + d1[0] * L1, b[1] + d1[1] * L1],
    d2 = dir(a1 + a2);
  return [b, p1, [p1[0] + d2[0] * L2, p1[1] + d2[1] * L2], a1 + a2];
}
function toWorld(P, p) {
  const sx = P.sc * P.sx,
    sy = P.sc * P.sy,
    cy = P.fy - FOOT0 * sy + P.by;
  const qx = p[0] * sx,
    qy = p[1] * sy,
    r = P.rot * D2R,
    c = Math.cos(r),
    s = Math.sin(r);
  return [P.x + qx * c - qy * s, cy + qx * s + qy * c];
}

/* ---------- poses ---------- */
const STAND = { lHip: 7, lKnee: 0, rHip: -7, rKnee: 0 };
const UP = {
  by: -12,
  sy: 1.08,
  sx: 0.95,
  lSh: 105,
  lEl: -20,
  rSh: -105,
  rEl: 20,
  ...STAND,
};
const CYCLE = timeline([
  {
    t: 0,
    ...STAND,
    lookX: 0,
    lookY: -1,
    track: 1,
    brow: 0.35,
    lid: 0,
    mouth: 0.42,
    ...UP,
  },
  { t: 0.15, e: "o", by: -4, sy: 1.02, sx: 0.99, lSh: 80, lEl: -30, rSh: -80, rEl: 30 },
  { t: 0.31, by: 0, sy: 1, sx: 1, lSh: 62, lEl: -38, rSh: -62, rEl: 38 },
  {
    t: 0.41,
    by: 7,
    sy: 0.92,
    sx: 1.06,
    lSh: 48,
    lEl: -45,
    rSh: -48,
    rEl: 45,
    lHip: 14,
    lKnee: -24,
    rHip: -14,
    rKnee: 24,
  },
  { t: PERIOD, e: "o", ...UP },
]);
const HAPPY = { brow: 0.9, lid: 0, mouth: 1 };
const ARMS_UP = { lSh: 158, lEl: 12, rSh: -158, rEl: -12 };
const FINAL = timeline([
  { ...CYCLE(0), t: 0 },
  {
    t: 0.11,
    e: "o",
    by: -26,
    sy: 1.06,
    sx: 0.96,
    ...ARMS_UP,
    ...HAPPY,
    lookY: -1,
    track: 1,
  },
  { t: 0.25, e: "i", by: 3, sy: 0.92, sx: 1.07, track: 0.2, lookY: -0.2 },
  { t: FIN, e: "o", by: 0, sy: 1, sx: 1, lEl: 25, rEl: -25 },
]);
const STATIC = { ...CYCLE(0.31), ...HAPPY, track: 0, lookY: 0 };
const BALL_CY = toWorld(CYCLE(0), [0, -77])[1] - BALL_R;

/* ---------- piezas ---------- */
function glove(p) {
  const g = el("g", {}, p);
  el(
    "ellipse",
    { cx: 0, cy: -5, rx: 8, ry: 5, fill: "#fff", stroke: INK, "stroke-width": 2.5 },
    g,
  );
  el(
    "circle",
    { cx: 0, cy: 7, r: 12.5, fill: "#fff", stroke: INK, "stroke-width": 2.8 },
    g,
  );
  el(
    "path",
    {
      d: "M-6,14 q3,3 6,0 M0,14 q3,3 6,0 M-8,3 q-4,4 -1,8",
      fill: "none",
      stroke: INK,
      "stroke-width": 1.8,
      "stroke-linecap": "round",
    },
    g,
  );
  return g;
}
function boot(p) {
  const g = el("g", {}, p);
  el(
    "path",
    {
      d: "M-13,-7 C-13,-15 13,-15 13,-7 L15,8 C15,14 -15,14 -15,8 Z",
      fill: SKY,
      stroke: INK,
      "stroke-width": 2.6,
      "stroke-linejoin": "round",
    },
    g,
  );
  el(
    "path",
    {
      d: "M-5,-8 h10 M-5,-4 h10 M-5,0 h10 M-14,9 h28",
      fill: "none",
      stroke: "#2f6fb8",
      "stroke-width": 1.8,
      "stroke-linecap": "round",
    },
    g,
  );
  [-12, -2, 8].forEach((x) =>
    el("rect", { x, y: 13, width: 5, height: 4, rx: 1, fill: INK }, g),
  );
  return g;
}
function makeChar(parent) {
  const id = "lng" + UID++,
    root = el("g", {}, parent),
    defs = el("defs", {}, root);
  [
    ["l", -EX],
    ["r", EX],
  ].forEach(([n, x]) => {
    const c = el("clipPath", { id: id + n }, defs);
    el("ellipse", { cx: x, cy: EY, rx: ERX, ry: ERY }, c);
  });
  const mc = el("clipPath", { id: id + "m" }, defs),
    mclip = el("path", {}, mc);
  const g = el("g", {}, root);
  const LS = (w, c) => ({
    fill: "none",
    stroke: c,
    "stroke-width": w,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
  const arm = [0, 1].map(() => [
    el("path", LS(14, INK), g),
    el("path", LS(9, "#fff"), g),
  ]);
  const leg = [0, 1].map(() => [
    el("path", LS(15, INK), g),
    el("path", LS(10, "#fff"), g),
    boot(g),
  ]);
  const body = el("g", {}, g);
  el("circle", { r: 76, fill: "#fff" }, body);
  el("image", { href: LNG_LOGO, x: -77, y: -77, width: 154, height: 154 }, body);
  const cheeks = el("g", {}, body);
  [-33, 33].forEach((x) =>
    el("ellipse", { cx: x, cy: 14, rx: 7, ry: 4, fill: "#ff7a8a" }, cheeks),
  );
  const eyes = [-EX, EX].map((x, i) => {
    el("ellipse", { cx: x, cy: EY, rx: ERX, ry: ERY, fill: "#fff" }, body);
    const cl = el("g", { "clip-path": `url(#${id}${i ? "r" : "l"})` }, body);
    const iris = el("g", {}, cl);
    el("circle", { cx: x, cy: EY + 2, r: 7, fill: "#3d8fe0" }, iris);
    el("circle", { cx: x, cy: EY + 2, r: 4, fill: "#0b1020" }, iris);
    el("circle", { cx: x + 2.2, cy: EY - 0.5, r: 1.7, fill: "#fff" }, iris);
    const lid = el("g", {}, cl);
    const lr = el(
      "rect",
      { x: -20, y: -ERY - 14, width: 40, height: 0, fill: "#1d3a7c" },
      lid,
    );
    el(
      "ellipse",
      { cx: x, cy: EY, rx: ERX, ry: ERY, fill: "none", stroke: INK, "stroke-width": 2.4 },
      body,
    );
    const brow = el(
      "path",
      {
        d: "M-11,3 Q0,-6 11,3",
        fill: "none",
        stroke: "#0f1a33",
        "stroke-width": 6,
        "stroke-linecap": "round",
      },
      body,
    );
    return { x, iris, lid, lr, brow };
  });
  const flame = el(
    "ellipse",
    { cx: 0, cy: -22, rx: 11, ry: 15, fill: "#ffd23f", opacity: 0.28 },
    body,
  );
  const mouth = el(
    "path",
    { fill: "#6b0f1f", stroke: INK, "stroke-width": 2.6, "stroke-linejoin": "round" },
    body,
  );
  const mIn = el("g", { "clip-path": `url(#${id}m)` }, body);
  const teeth = el("rect", { x: -30, width: 60, height: 7, fill: "#fff" }, mIn);
  const tongue = el("ellipse", { cx: 3, rx: 11, ry: 7, fill: "#e8546a" }, mIn);
  const front = el("g", {}, g);
  const gl = [glove(front), glove(front)];

  return function render(P, ball, t) {
    const sx = P.sc * P.sx,
      sy = P.sc * P.sy,
      cy = P.fy - FOOT0 * sy + P.by;
    g.setAttribute(
      "transform",
      `translate(${P.x},${cy}) rotate(${P.rot}) scale(${sx},${sy})`,
    );
    [
      [P.lSh, P.lEl],
      [P.rSh, P.rEl],
    ].forEach(([a1, a2], i) => {
      const c = chain(SH[i], a1, a2, UA, FA),
        d = `M${c[0]}L${c[1]}L${c[2]}`;
      arm[i][0].setAttribute("d", d);
      arm[i][1].setAttribute("d", d);
      gl[i].setAttribute("transform", `translate(${c[2]}) rotate(${c[3]})`);
    });
    [
      [P.lHip, P.lKnee],
      [P.rHip, P.rKnee],
    ].forEach(([a1, a2], i) => {
      const c = chain(HIP[i], a1, a2, TH, SN),
        d = `M${c[0]}L${c[1]}L${c[2]}`;
      leg[i][0].setAttribute("d", d);
      leg[i][1].setAttribute("d", d);
      leg[i][2].setAttribute("transform", `translate(${c[2]}) rotate(${c[3] * 0.4})`);
    });
    let lx = P.lookX,
      ly = P.lookY;
    if (ball && P.track > 0) {
      const vx = ball[0] - P.x,
        vy = ball[1] - cy,
        n = Math.hypot(vx, vy) || 1;
      lx = lerp(lx, vx / n, P.track);
      ly = lerp(ly, vy / n, P.track);
    }
    const b = P.brow;
    eyes.forEach((e, i) => {
      const sg = i ? -1 : 1;
      e.iris.setAttribute("transform", `translate(${lx * 4},${ly * 5})`);
      e.lid.setAttribute(
        "transform",
        `translate(${e.x},${EY}) rotate(${sg * (b < 0 ? -b * 14 : 0)})`,
      );
      e.lr.setAttribute("height", Math.max(0, P.lid * 2 * ERY + 12));
      e.lr.style.display = P.lid > 0.02 ? "" : "none";
      e.brow.setAttribute(
        "transform",
        `translate(${e.x},${-40 - b * 5}) rotate(${sg * (b < 0 ? -b * 22 : -b * 5)})`,
      );
    });
    const m = P.mouth;
    const Lx = lerp(-14, -23, m),
      Ly = lerp(21, 10, m),
      Rx = lerp(16, 23, m),
      Ry = lerp(13, 10, m),
      tc = lerp(18, 13, m),
      bc = lerp(23, 50, m);
    const md = `M${Lx},${Ly} Q0,${tc} ${Rx},${Ry} Q0,${bc} ${Lx},${Ly}Z`;
    mouth.setAttribute("d", md);
    mclip.setAttribute("d", md);
    teeth.setAttribute("y", 0.25 * Ly + 0.5 * tc + 0.25 * Ry - 3);
    tongue.setAttribute("cy", 0.25 * Ly + 0.5 * bc + 0.25 * Ry - 5);
    cheeks.style.opacity = m * 0.7;
    flame.style.opacity = 0.18 + 0.14 * Math.sin(t * 38) * Math.sin(t * 23);
  };
}
function makeBall(parent) {
  const id = "lngb" + UID++,
    g = el("g", {}, parent),
    defs = el("defs", {}, g);
  const c = el("clipPath", { id: id + "c" }, defs);
  el("circle", { r: 20 }, c);
  const rg = el("radialGradient", { id: id + "g", cx: "35%", cy: "30%", r: "75%" }, defs);
  el("stop", { offset: "55%", "stop-color": "#000", "stop-opacity": 0 }, rg);
  el("stop", { offset: "100%", "stop-color": "#0b1a3a", "stop-opacity": 0.35 }, rg);
  const sq = el("g", {}, g);
  el("circle", { r: 20, fill: "#fff" }, sq);
  const rot = el("g", { "clip-path": `url(#${id}c)` }, sq);
  const pent = (cx, cy, r, a0) => {
    let s = "";
    for (let k = 0; k < 5; k++) {
      const a = (a0 + k * 72 - 90) * D2R;
      s +=
        (k ? "L" : "M") +
        (cx + r * Math.cos(a)).toFixed(2) +
        "," +
        (cy + r * Math.sin(a)).toFixed(2);
    }
    return s + "Z";
  };
  let d = pent(0, 0, 7.5, 0),
    seams = "";
  for (let k = 0; k < 5; k++) {
    const a = (k * 72 - 54) * D2R,
      v = (k * 72 - 90) * D2R;
    d += pent(19 * Math.cos(a), 19 * Math.sin(a), 8.5, k * 72 + 216);
    seams += `M${7.5 * Math.cos(v)},${7.5 * Math.sin(v)}L${15 * Math.cos(v)},${15 * Math.sin(v)}`;
  }
  el("path", { d, fill: INK }, rot);
  el("path", { d: seams, stroke: INK, "stroke-width": 1.6 }, rot);
  el("circle", { r: 20, fill: `url(#${id}g)` }, sq);
  el("circle", { r: 20, fill: "none", stroke: INK, "stroke-width": 2.4 }, sq);
  el(
    "ellipse",
    {
      cx: -7,
      cy: -10,
      rx: 6,
      ry: 3.2,
      fill: "#fff",
      opacity: 0.75,
      transform: "rotate(-35 -7 -10)",
    },
    sq,
  );
  return (x, y, r, q, visible) => {
    g.style.display = visible ? "" : "none";
    g.setAttribute("transform", `translate(${x},${y})`);
    sq.setAttribute("transform", `scale(${1 / q},${q})`);
    rot.setAttribute("transform", `rotate(${r})`);
  };
}
function makeTap(parent) {
  const g = el("g", {}, parent);
  let d = "";
  for (let k = 0; k < 8; k++) {
    const a = k * 45 * D2R;
    d += `M${10 * Math.cos(a)},${10 * Math.sin(a)}L${20 * Math.cos(a)},${20 * Math.sin(a)}`;
  }
  el("path", { d, stroke: FIRE, "stroke-width": 3.5, "stroke-linecap": "round" }, g);
  return (x, y, u) => {
    if (u < 0 || u > 1) {
      g.style.display = "none";
      return;
    }
    g.style.display = "";
    g.setAttribute("transform", `translate(${x},${y}) scale(${0.7 * (0.6 + u * 1.3)})`);
    g.style.opacity = 1 - u;
  };
}

/* ---------- escena ---------- */
function buildScene(svg) {
  const id = "lngs" + UID++,
    defs = el("defs", {}, svg);
  const rg = el(
    "radialGradient",
    { id, gradientUnits: "userSpaceOnUse", cx: VW / 2, cy: 300, r: 420 },
    defs,
  );
  el("stop", { offset: "0", "stop-color": "#f4f6fb" }, rg);
  el("stop", { offset: "1", "stop-color": "#d9deea" }, rg);
  el(
    "rect",
    { x: -800, y: -1200, width: VW + 1600, height: VH + 2400, fill: `url(#${id})` },
    svg,
  );
  el(
    "rect",
    { x: -800, y: GROUND, width: VW + 1600, height: 1600, fill: "#d3d9e6" },
    svg,
  );
  el(
    "line",
    {
      x1: -800,
      y1: GROUND,
      x2: VW + 800,
      y2: GROUND,
      stroke: "#bdc6d8",
      "stroke-width": 2,
    },
    svg,
  );
  const shC = el(
    "ellipse",
    { cy: GROUND + 3, ry: 7, fill: "#0f2c63", opacity: 0.16 },
    svg,
  );
  const shB = el(
    "ellipse",
    { cx: VW / 2, cy: GROUND + 3, rx: 14, ry: 3, fill: "#0f2c63" },
    svg,
  );
  const char = makeChar(svg),
    ball = makeBall(svg),
    tap = makeTap(svg);
  const lab = el(
    "text",
    {
      x: VW / 2,
      y: 508,
      "text-anchor": "middle",
      "font-family": FONT,
      "font-weight": 800,
      "font-size": 22,
      fill: BLUE,
    },
    svg,
  );
  el(
    "rect",
    {
      x: 66,
      y: 524,
      width: 228,
      height: 18,
      rx: 9,
      fill: "#fff",
      stroke: "#b9c6de",
      "stroke-width": 2,
    },
    svg,
  );
  const bar = el("rect", { x: 70, y: 528, width: 0, height: 10, rx: 5, fill: BLUE }, svg);
  const shine = el(
    "rect",
    { x: 73, y: 528, width: 0, height: 4, rx: 2, fill: "#fff", opacity: 0.45 },
    svg,
  );

  return function render(t, tFinal, progress, label, reduce) {
    const finale = tFinal !== null;
    const P = reduce ? STATIC : !finale ? CYCLE((t + OFF) % PERIOD) : FINAL(t - tFinal);
    let bx = VW / 2,
      by = BALL_CY,
      br = 0,
      q = 1;
    if (!finale) {
      const ph = ((t + OFF) % PERIOD) / PERIOD;
      by = BALL_CY - BALL_H * 4 * ph * (1 - ph);
      br = (t + OFF) * 500;
      q = ph < 0.05 || ph > 0.96 ? 0.82 : 1;
    } else {
      const d = t - tFinal;
      bx += 40 * d;
      by = BALL_CY - 1000 * d;
      br = (t + OFF) * 500 + d * 900;
      q = d < 0.04 ? 0.8 : 1;
    }
    char(P, [bx, by], t);
    ball(bx, by, br, q, !reduce);
    shC.setAttribute("cx", P.x);
    shC.setAttribute("rx", 52 * P.sc * (1 + P.by / 120));
    shB.style.opacity = reduce ? 0 : 0.14 * clamp(1 - (GROUND - by - BALL_R) / 300);
    const since = (t + OFF) % PERIOD;
    tap(
      VW / 2,
      BALL_CY + BALL_R - 4,
      !reduce && t > OFF * 0.9 && (!finale || t < tFinal + 0.1) ? since / 0.1 : -1,
    );
    const w = 220 * progress;
    bar.setAttribute("width", w);
    shine.setAttribute("width", Math.max(0, w - 6));
    lab.textContent =
      progress < 1 ? `${label}… ${Math.round(progress * 100)} %` : "¡Listo!";
  };
}

/* ---------- componente ---------- */
export default function LoaderLNG({
  progress,
  done = false,
  onFinish,
  label = "Cargando",
  fullscreen = true,
  className,
  style,
}) {
  const wrapRef = useRef(null);
  const svgRef = useRef(null);
  const live = useRef({ progress, done, onFinish, label });
  live.current = { progress, done, onFinish, label };

  useEffect(() => {
    const svg = svgRef.current,
      wrap = wrapRef.current;
    if (!svg || !wrap) return;
    const render = buildScene(svg);
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0,
      last = performance.now(),
      t = 0,
      shown = 0,
      prevPh = null,
      tFinal = null,
      finished = false;

    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      const L = live.current;
      const target = L.done
        ? 1
        : typeof L.progress === "number"
          ? clamp(L.progress)
          : 0.92 * (1 - Math.exp(-t / 2.5));
      shown += (target - shown) * Math.min(1, dt * (L.done ? 8 : 5));
      if (L.done && shown > 0.995) shown = 1;

      // el remate final arranca justo en un cabezazo, cuando la barra ya está en 100 %
      const ph = ((t + OFF) % PERIOD) / PERIOD;
      if (tFinal === null && shown >= 1 && prevPh !== null && (ph < prevPh || reduce))
        tFinal = t - (reduce ? 0 : ph * PERIOD);
      prevPh = ph;

      render(t, tFinal, shown, L.label, reduce);
      wrap.setAttribute("aria-valuenow", String(Math.round(shown * 100)));
      if (tFinal !== null)
        wrap.style.opacity = String(1 - clamp((t - tFinal - FIN) / FADE));

      if (tFinal !== null && t > tFinal + FIN + FADE) {
        if (!finished) {
          finished = true;
          L.onFinish?.();
        }
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      svg.replaceChildren();
    };
  }, []);

  const base = fullscreen
    ? { position: "fixed", inset: 0, zIndex: 9999 }
    : { position: "relative", width: "100%", height: "100%" };

  return (
    <div
      ref={wrapRef}
      className={className}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      style={{
        ...base,
        background: "#dde2ec",
        overflow: "hidden",
        touchAction: "none",
        ...style,
      }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${VW} ${VH}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }}
      />
    </div>
  );
}
