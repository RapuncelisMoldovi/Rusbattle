// kit.mjs — материалы, геометрия и слои объёмной иконки направления «Гравюра».
// Сетка 32×32, ключевой свет сверху-слева. Слои в SVG собирает build.mjs.

export const SIZE = 32;

/** g — [свет, середина, тень] градиента; hi — блик; lo — притенение; ink — контур */
export const MAT = {
  bronze: { g: ["#f0c878", "#c98a36", "#8e5016"], hi: "#ffedbc", lo: "#4a260a", ink: "#1f1106" },
  gold: { g: ["#fff0b0", "#e6b94a", "#b27a18"], hi: "#fffbe0", lo: "#6e4808", ink: "#221404" },
  steel: { g: ["#fbf5e2", "#cfc19f", "#8a7a5e"], hi: "#ffffff", lo: "#4e4230", ink: "#1a150e" },
  bone: { g: ["#fdf6e4", "#e0cda6", "#a68c64"], hi: "#ffffff", lo: "#5c4a32", ink: "#1c150c" },
  parchment: { g: ["#f8e9c4", "#dcbd84", "#a8824c"], hi: "#fffbe8", lo: "#5e4424", ink: "#1f150a" },
  wood: { g: ["#c98a50", "#8e5a2c", "#56341a"], hi: "#e8b078", lo: "#2e1a0c", ink: "#160d06" },
  rock: { g: ["#cdbfa6", "#8e7e68", "#524638"], hi: "#f0e8d8", lo: "#2a241c", ink: "#14110c" },
  blood: { g: ["#f4907a", "#cc4430", "#88221a"], hi: "#ffc9b4", lo: "#420e08", ink: "#180704" },
  leaf: { g: ["#cdea8c", "#86b844", "#4c7820"], hi: "#f0ffcc", lo: "#27420f", ink: "#101c07" },
  moss: { g: ["#a6cf80", "#5e9444", "#2c5826"], hi: "#d8f0b8", lo: "#16300f", ink: "#0b1607" },
  fire: { g: ["#fff4bc", "#ffb840", "#e8661a"], hi: "#ffffff", lo: "#802a08", ink: "#241004" },
  ember: { g: ["#ffe7a0", "#f5a838", "#c86a18"], hi: "#fffbe8", lo: "#6e3206", ink: "#241204" },
  water: { g: ["#c8e8ff", "#6aabe8", "#2c6cb8"], hi: "#ffffff", lo: "#143672", ink: "#081428" },
  arcane: { g: ["#e6c8ff", "#a876d8", "#5a3694"], hi: "#fbefff", lo: "#28144e", ink: "#100820" },
  leather: { g: ["#e0a878", "#a4623a", "#66341c"], hi: "#ffd6b0", lo: "#3a1c0c", ink: "#1c0d06" },
  skin: { g: ["#fde6c8", "#e2b48a", "#a97c52"], hi: "#fff6e6", lo: "#5e3e24", ink: "#1e130a" },
  silver: { g: ["#ffffff", "#cdd2dc", "#808898"], hi: "#ffffff", lo: "#3c414e", ink: "#12141a" },
  glass: { g: ["#f6fcff", "#c6dbea", "#7d98b2"], hi: "#ffffff", lo: "#3a5066", ink: "#0e1a26" },
  core: { g: ["#fffbe6", "#ffe98a", "#ffc650"], hi: "#ffffff", lo: "#b8781a", ink: "#2a1606" },
  yahont: { g: ["#a6d8ff", "#3b82dc", "#153f96"], hi: "#eaf8ff", lo: "#0b2258", ink: "#08122a" },
};

// ---------- геометрия ----------

const f = (v) => String(Math.round(v * 100) / 100);

/** путь → абсолютные команды [cmd, числа]; H/V сводятся к L, S/T — к C/Q */
export function parse(d) {
  const toks = d.match(/[A-Za-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
  const argc = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 };
  const out = [];
  let i = 0, cmd, x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0;
  while (i < toks.length) {
    if (/^[A-Za-z]$/.test(toks[i])) cmd = toks[i++];
    const up = cmd.toUpperCase(), rel = cmd !== up;
    if (up === "Z") { out.push(["Z", []]); x = sx; y = sy; continue; }
    const v = toks.slice(i, i + argc[up]).map(Number);
    i += argc[up];
    if (v.length < argc[up] || v.some(Number.isNaN)) throw new Error("битый путь: " + d);
    const P = (vx, vy) => [rel ? vx + x : vx, rel ? vy + y : vy];
    if (up === "M") { [x, y] = P(v[0], v[1]); sx = x; sy = y; out.push(["M", [x, y]]); cmd = rel ? "l" : "L"; }
    else if (up === "L") { [x, y] = P(v[0], v[1]); out.push(["L", [x, y]]); }
    else if (up === "H") { x = rel ? x + v[0] : v[0]; out.push(["L", [x, y]]); }
    else if (up === "V") { y = rel ? y + v[0] : v[0]; out.push(["L", [x, y]]); }
    else if (up === "C") { const p = [P(v[0], v[1]), P(v[2], v[3]), P(v[4], v[5])]; px = p[1][0]; py = p[1][1]; [x, y] = p[2]; out.push(["C", p.flat()]); }
    else if (up === "S") { const p = [[2 * x - px, 2 * y - py], P(v[0], v[1]), P(v[2], v[3])]; px = p[1][0]; py = p[1][1]; [x, y] = p[2]; out.push(["C", p.flat()]); }
    else if (up === "Q") { const p = [P(v[0], v[1]), P(v[2], v[3])]; px = p[0][0]; py = p[0][1]; [x, y] = p[1]; out.push(["Q", p.flat()]); }
    else if (up === "T") { const c = [2 * x - px, 2 * y - py]; [x, y] = P(v[0], v[1]); px = c[0]; py = c[1]; out.push(["Q", [...c, x, y]]); }
    else if (up === "A") { const e = P(v[5], v[6]); out.push(["A", [v[0], v[1], v[2], v[3], v[4], ...e]]); [x, y] = e; }
    if (!"CSQT".includes(up)) { px = x; py = y; }
  }
  return out;
}

export const fmt = (abs) => abs.map(([c, v]) => c === "A"
  ? `A${f(v[0])} ${f(v[1])} ${f(v[2])} ${v[3]} ${v[4]} ${f(v[5])} ${f(v[6])}`
  : c + v.map(f).join(" ")).join("");

/** применить матрицу [a b c d e f] к пути; дуги переживают поворот, равномерный масштаб и зеркальность */
export function xf(d, m) {
  const det = m[0] * m[3] - m[1] * m[2], s = Math.sqrt(Math.abs(det));
  const tilt = Math.atan2(m[1], m[0]) * 180 / Math.PI;
  const P = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  return fmt(parse(d).map(([c, v]) => {
    if (c === "Z") return ["Z", []];
    if (c === "A") {
      const [ex, ey] = P(v[5], v[6]);
      return ["A", [v[0] * s, v[1] * s, v[2] + (det < 0 ? -tilt : tilt), det < 0 ? 1 - v[3] : v[3], v[4], ex, ey]];
    }
    const o = [];
    for (let k = 0; k < v.length; k += 2) o.push(...P(v[k], v[k + 1]));
    return [c, o];
  }));
}

// матрица SVG — [a b c d e f]; mul(A, B, C) применяет A, затем B, затем C
const mul = (...ms) => ms.reduce((a, m) => [
  m[0] * a[0] + m[2] * a[1], m[1] * a[0] + m[3] * a[1],
  m[0] * a[2] + m[2] * a[3], m[1] * a[2] + m[3] * a[3],
  m[0] * a[4] + m[2] * a[5] + m[4], m[1] * a[4] + m[3] * a[5] + m[5]]);
const rad = (deg) => (deg * Math.PI) / 180;

const R = (deg) => [Math.cos(rad(deg)), Math.sin(rad(deg)), -Math.sin(rad(deg)), Math.cos(rad(deg)), 0, 0];
const T = (dx, dy) => [1, 0, 0, 1, dx, dy];
const S = (k) => [k, 0, 0, k, 0, 0];

export const move = (d, dx, dy) => xf(d, T(dx, dy));
export const scl = (d, k, cx = 16, cy = 16) => xf(d, mul(T(-cx, -cy), S(k), T(cx, cy)));
export const rot = (d, deg, cx = 16, cy = 16) => xf(d, mul(T(-cx, -cy), R(deg), T(cx, cy)));
export const mir = (d, cx = 16) => xf(d, [-1, 0, 0, 1, 2 * cx, 0]);

/** многоугольник со скруглёнными углами */
export function poly(pts, r = 0) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = pts[(i + n - 1) % n], v = pts[i], q = pts[(i + 1) % n];
    const d1 = [v[0] - p[0], v[1] - p[1]], d2 = [q[0] - v[0], q[1] - v[1]];
    const l1 = Math.hypot(...d1), l2 = Math.hypot(...d2), rr = Math.min(r, l1 / 2, l2 / 2);
    out.push(`${i ? "L" : "M"}${f(v[0] - d1[0] / l1 * rr)} ${f(v[1] - d1[1] / l1 * rr)}Q${f(v[0])} ${f(v[1])} ${f(v[0] + d2[0] / l2 * rr)} ${f(v[1] + d2[1] / l2 * rr)}`);
  }
  return out.join("") + "Z";
}
export const rect = (x, y, w, h, r = 0) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r);
export const ellipse = (cx, cy, rx, ry = rx) =>
  `M${f(cx - rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)}A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`;

// ---------- слои ----------
// Каждый слой — объект с путём d в координатах иконки; place() переносит/поворачует их,
// и свет сверху-слева после поворота остаётся верным.

const layer = (kind, o, props) => ({ kind, o, ...props });

/** залитая деталь: градиент + светлый кант у кромок к свету + тёмный от света + контур */
export const shape = (mat, d, o = {}) => layer("shape", o, { mat, d });
/** шнур/стержень: толстая обводка с градиентом, бликом и контуром */
export const cord = (mat, d, o = {}) => layer("cord", o, { mat, d });
/** гравированная линия: тёмный рез с освещённой нижней кромкой */
export const cut = (d, o = {}) => layer("cut", o, { d });
/** блик */
export const glint = (d, o = {}) => layer("glint", o, { d });
/** плоская подкраска без контура: тень грани, прозрачное стекло, прорезь */
export const tint = (d, color, alpha = 1) => layer("tint", { color, alpha }, { d });

export const place = (layers, fn) => layers.map((l) => ({ ...l, d: fn(l.d) }));

/** градиенты, которые нужны перечисленным слоям */
export function gradientDefs(layers) {
  const need = new Set();
  for (const l of layers) if (l.mat) need.add(l.mat + (l.o.dir && l.o.dir !== "tl" ? "-" + l.o.dir : ""));
  return [...need].sort().map((key) => {
    const [name, mode] = key.split("-"), m = MAT[name];
    const stops = m.g.map((c, i) => `<stop offset="${["0", ".42", "1"][i]}" stop-color="${c}"/>`).join("");
    return mode === "r"
      ? `<radialGradient id="gi-${key}" cx=".38" cy=".34" r=".78">${stops}</radialGradient>`
      : `<linearGradient id="gi-${key}" x1="0" y1="0" x2="${mode === "v" ? 0 : 1}" y2="${mode === "h" ? 0 : 1}">${stops}</linearGradient>`;
  }).join("");
}

/** слои → разметка внутри <symbol>/<svg>; id обрезок уникальны через uid (id иконки) */
export function render(layers, uid) {
  let n = 0;
  return layers.map((l) => {
    const o = l.o, d = l.d, m = l.mat && MAT[l.mat];
    if (l.kind === "shape") {
      const rim = o.rim ?? 1, ink = o.ink ?? 1.1, k = `${uid}-${++n}`;
      const g = `url(#gi-${l.mat}${o.dir && o.dir !== "tl" ? "-" + o.dir : ""})`;
      // evenodd: вырезы внутри контура (дырки) работают и в заливке, и в клипе
      const rims = rim ? [
        o.hi !== 0 && `<path d="${d}" transform="translate(${f(.55 * rim)} ${f(.55 * rim)})" fill="none" stroke="${m.hi}" stroke-width="${f(2.1 * rim)}" stroke-opacity="${o.hi ?? .8}" stroke-linejoin="round"/>`,
        o.lo !== 0 && `<path d="${d}" transform="translate(${f(-.55 * rim)} ${f(-.55 * rim)})" fill="none" stroke="${m.lo}" stroke-width="${f(2.4 * rim)}" stroke-opacity="${o.lo ?? .5}" stroke-linejoin="round"/>`,
      ].filter(Boolean).join("") : "";
      return `<clipPath id="${k}"><path d="${d}"/></clipPath><g clip-path="url(#${k})"><path d="${d}" fill="${g}" stroke="none"/>${rims}</g>` +
        (ink ? `<path d="${d}" fill="none" stroke="${m.ink}" stroke-width="${f(ink)}" stroke-linejoin="round"/>` : "");
    }
    if (l.kind === "cord") {
      const w = o.w ?? 3, edge = o.ink ?? .55;
      return `<path d="${d}" fill="none" stroke="${m.ink}" stroke-width="${f(w + 2 * edge)}" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="${d}" fill="none" stroke="url(#gi-${l.mat})" stroke-width="${f(w)}" stroke-linecap="round" stroke-linejoin="round"/>` +
        (o.hi !== 0 ? `<path d="${d}" transform="translate(-.6 -.6)" fill="none" stroke="${m.hi}" stroke-width="${f(w * .3)}" stroke-opacity="${o.hi ?? .75}" stroke-linecap="round"/>` : "");
    }
    if (l.kind === "cut") {
      const w = o.w ?? 1, c = MAT[o.mat || "bronze"];
      return (o.relief === false ? "" : `<path d="${d}" transform="translate(${f(o.relief ?? .55)} ${f(o.relief ?? .55)})" fill="none" stroke="${c.hi}" stroke-width="${f(w)}" stroke-opacity="${o.reliefAlpha ?? .6}" stroke-linecap="round"/>`) +
        `<path d="${d}" fill="none" stroke="${o.color || c.ink}" stroke-width="${f(w)}" stroke-opacity="${o.alpha ?? .85}" stroke-linecap="round"/>`;
    }
    if (l.kind === "tint") return `<path d="${d}" fill="${o.color}" fill-opacity="${o.alpha}" stroke="none"/>`;
    // glint
    return `<path d="${d}" fill="#fff" stroke="none" opacity="${o.alpha ?? .7}"/>`;
  }).join("");
}
