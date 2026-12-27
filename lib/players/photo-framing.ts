export type Framing = { x: number; y: number; zoom: number };
export const centered: Framing = { x: 0, y: 0, zoom: 1 };

// Puntos de referencia de la sesión del club. Los originales y las siluetas
// guardadas tienen márgenes diferentes. No se vuelve a ampliar una foto editada.
type SessionPhoto = {
  original: [width: number, height: number, eyeX: number, eyeY: number, zoom: number];
  saved?: [eyeX: number, eyeY: number, zoom: number];
};
const session: Record<string, SessionPhoto> = {
  "facundo-ioszt": {
    original: [1694, 2212, 0.4762, 0.1675, 1.416],
    saved: [0.5101, 0.183, 1.219],
  },
  "franco-linardi": {
    original: [1474, 2611, 0.4599, 0.1918, 1.387],
    saved: [0.5074, 0.1979, 1.133],
  },
  "matias-ponziani": {
    original: [1432, 2062, 0.4508, 0.1984, 1.508],
    saved: [0.4731, 0.1911, 1.106],
  },
  "julian-cerino": {
    original: [1718, 2486, 0.48, 0.1916, 1.379],
    saved: [0.486, 0.2132, 1.058],
  },
  "facundo-labandeira": {
    original: [1710, 2356, 0.4705, 0.2175, 1.561],
    saved: [0.4891, 0.1794, 1.214],
  },
  "julian-sturtz": {
    original: [1359, 2460, 0.4603, 0.2148, 1.582],
    saved: [0.4949, 0.1896, 1.112],
  },
  "ezequiel-guerri": {
    original: [1744, 2285, 0.4973, 0.217, 1.517],
    saved: [0.5129, 0.1835, 1.39],
  },
  "tomas-giacche": {
    original: [1964, 2396, 0.4879, 0.2642, 1.512],
    saved: [0.5032, 0.1776, 1.276],
  },
  "ezequiel-garcia": {
    original: [1683, 2215, 0.5165, 0.2076, 1.78],
    saved: [0.5093, 0.1569, 1.523],
  },
  "agustin-lopez": {
    original: [1443, 1922, 0.5059, 0.2168, 1.599],
    saved: [0.5231, 0.1688, 1.294],
  },
  "mariano-linardi": {
    original: [1444, 2200, 0.4914, 0.2375, 1.515],
    saved: [0.4655, 0.2191, 1.049],
  },
  "juan-ignacio-rodriguez": { original: [1378, 2251, 0.5293, 0.2508, 1.395] },
  "bautista-toledo": {
    original: [1390, 2151, 0.4941, 0.2234, 1.385],
    saved: [0.5114, 0.2099, 1.022],
  },
  "juan-pablo-regueiro": {
    original: [1529, 2071, 0.4887, 0.1977, 1.529],
    saved: [0.49, 0.2036, 1.017],
  },
};

function key(name: string) {
  return name
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-");
}

function aligned(aspect: number, eyeX: number, eyeY: number, zoom: number): Framing {
  return { x: (0.5 - eyeX) * aspect * zoom, y: 0.25 - 0.5 + (0.5 - eyeY) * zoom, zoom };
}

export function originalFraming(filename: string, width: number, height: number) {
  const preset = session[key(filename.replace(/\.[^.]+$/, ""))]?.original;
  if (!preset || preset[0] !== width || preset[1] !== height) return centered;
  return aligned(width / height, preset[2], preset[3], preset[4]);
}

export function savedFraming(name: string, photo?: string) {
  const preset = session[key(name)]?.saved;
  if (!preset || !photo?.startsWith("data:image/webp;base64,")) return centered;
  // La cabecera VP8X conserva el ancho y alto menos uno en bytes 24 a 29.
  // Las únicas siluetas de esta sesión en el directorio tienen estos dos tamaños.
  try {
    const header = atob(photo.slice(photo.indexOf(",") + 1).slice(0, 40));
    if (header.slice(12, 16) !== "VP8X") return centered;
    const dimension = (i: number) =>
      1 +
      header.charCodeAt(i) +
      256 * header.charCodeAt(i + 1) +
      65536 * header.charCodeAt(i + 2);
    const width = dimension(24),
      height = dimension(27);
    if ((width === 445 && height === 512) || (width === 334 && height === 384)) {
      return aligned(width / height, ...preset);
    }
  } catch {
    return centered;
  }
  return centered;
}
