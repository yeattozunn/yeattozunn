// Limonata: pure function of time. window.seek(t) paints frame t (see lib/motion.js).
// Timing is in beats (u) at 120 BPM; docs/shotlist.md is the plan.
import * as M from './lib/motion.js';

const { W, H, E, TAU, prog, lerp, clamp, springU, springKeys, SPRING, wobble, ring, hash01, font, fitSize, layout, fill, rrect } = M;
// skip the first sliver of a spring: a wide, near-flat glyph reads as a stray line
const glyph = (ctx, ch, x, y, f, c, sx = 1, sy = 1, ...a) => { if (sy > 0.08) M.glyph(ctx, ch, x, y, f, c, sx, sy, ...a); };

const C = {
  green: '#0B5A3C', yellow: '#FFD21F', rind: '#F5B000', cream: '#FFF6D8', pulp: '#FFE04A', juice: '#FFE352',
  coral: '#FF6243', sky: '#8FD6F2', pink: '#FF9DC4', blue: '#2E63E8', mint: '#35C07A', leaf: '#1E9A5C',
};
const F = 'Display';
const CX = W / 2;

const HITS = [
  [0, 'lands on L', 'tok', { pitch: 'F4' }],
  [0.5, 'lands on İ', 'tok', { pitch: 'A4' }],
  [1, 'lands on M', 'tok', { pitch: 'C5' }],
  [1.5, 'lands on N', 'tok', { pitch: 'F5' }],
  [2, 'drops into the O', 'thud+boing', { pitch: 200, to: 90 }],
  [3, 'jumps out', 'boing', { pitch: 'F4', to: 'C6' }],
  [4, 'knife', 'click+whoosh', { len: 0.25, from: 6000, to: 1500, gain: 0.5 }],
  [5, 'TAZE 1', 'pop', { pitch: 'A5' }],
  [6, 'TAZE 2', 'pop', { pitch: 'D6' }],
  [7, 'squeeze', 'boing', { pitch: 'D5', to: 'D4' }],
  [8, 'camera follows the drop', 'whoosh', { len: 0.5, from: 2600, to: 500 }],
  [8.5, 'drop lands', 'blip+tok', { pitch: 'F6' }],
  [9, 'SU', 'pop+whoosh', { len: 0.9, from: 900, to: 2200, anchor: 'start', gain: 0.3 }],
  [11, 'ŞEKER 1', 'pop', { pitch: 'C5' }],
  [11.5, 'ŞEKER 2', 'tick', {}],
  [12, 'ŞEKER 3', 'tick', {}],
  [13, 'BUZ 1', 'bell+pop', { pitch: 'C6', gain: 0.3 }],
  [13.5, 'BUZ 2', 'bell', { pitch: 'E6', gain: 0.2 }],
  [14, 'BUZ 3', 'bell', { pitch: 'G6', gain: 0.2 }],
  [15, 'NANE 1', 'pop', { pitch: 'G5' }],
  [15.5, 'NANE 2', 'pop', { pitch: 'C6', gain: 0.2 }],
  [16, 'straw', 'thud+click', {}],
  [16.5, 'lemon on the rim', 'tok', { pitch: 'C6' }],
  [17, 'H', 'tok', { pitch: 'F4' }],
  [17.5, 'Ü', 'tok', { pitch: 'A4' }],
  [18, 'Ü', 'tok', { pitch: 'C5' }],
  [18.5, 'Ü', 'tok', { pitch: 'E5' }],
  [19, 'P', 'tok', { pitch: 'G5' }],
  [19.5, 'slurp runs dry', 'riser', { len: 1.2, gain: 0.3 }],
  [20, 'OH', 'impact', {}],
  [20.5, 'BE!', 'thud', {}],
  [21.6, 'giant lemon rolls through', 'whoosh', { len: 0.7, from: 300, to: 1800 }],
  [22, 'LİMON', 'pop', { pitch: 'F5' }],
  [23, 'ATA', 'thud+bell', { pitch: 'F5' }],
  [24, 'glass', 'pop', { pitch: 'C6' }],
];

// ---------------------------------------------------------------- props

// Whole lemon, long axis horizontal, r = half its height.
function lemonPath(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(-1.52 * r, 0);
  ctx.bezierCurveTo(-1.5 * r, -0.2 * r, -1.3 * r, -0.2 * r, -1.16 * r, -0.42 * r);
  ctx.bezierCurveTo(-0.85 * r, -0.88 * r, -0.42 * r, -r, 0, -r);
  ctx.bezierCurveTo(0.42 * r, -r, 0.85 * r, -0.88 * r, 1.16 * r, -0.42 * r);
  ctx.bezierCurveTo(1.3 * r, -0.2 * r, 1.5 * r, -0.2 * r, 1.52 * r, 0);
  ctx.bezierCurveTo(1.5 * r, 0.2 * r, 1.3 * r, 0.2 * r, 1.16 * r, 0.42 * r);
  ctx.bezierCurveTo(0.85 * r, 0.88 * r, 0.42 * r, r, 0, r);
  ctx.bezierCurveTo(-0.42 * r, r, -0.85 * r, 0.88 * r, -1.16 * r, 0.42 * r);
  ctx.bezierCurveTo(-1.3 * r, 0.2 * r, -1.5 * r, 0.2 * r, -1.52 * r, 0);
  ctx.closePath();
}
function lemon(ctx, x, y, r, rot = 0, sx = 1, sy = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.rotate(rot);
  lemonPath(ctx, r); ctx.fillStyle = C.rind; ctx.fill();
  ctx.save(); lemonPath(ctx, r); ctx.clip();
  ctx.translate(-0.1 * r, -0.17 * r); lemonPath(ctx, r); ctx.fillStyle = C.yellow; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = C.cream; ctx.lineCap = 'round'; ctx.lineWidth = 0.11 * r;
  ctx.beginPath(); ctx.ellipse(-0.08 * r, -0.04 * r, 0.92 * r, 0.72 * r, 0, Math.PI * 1.13, Math.PI * 1.4); ctx.stroke();
  ctx.fillStyle = C.rind;
  for (const [a, b] of [[0.35, -0.1], [0.6, 0.18], [0.1, 0.3], [-0.35, 0.35], [0.45, 0.45], [-0.6, 0.05]]) {
    ctx.beginPath(); ctx.arc(a * r, b * r, 0.035 * r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function leaf(ctx, x, y, len, rot, color = C.leaf, vein = C.green) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.4, -len * 0.5, len, 0); ctx.quadraticCurveTo(len * 0.4, len * 0.5, 0, 0);
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = vein; ctx.lineWidth = len * 0.045; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(len * 0.08, 0); ctx.lineTo(len * 0.8, 0);
  for (const k of [0.3, 0.5]) { ctx.moveTo(len * k, 0); ctx.lineTo(len * (k + 0.13), -len * 0.12); ctx.moveTo(len * k, 0); ctx.lineTo(len * (k + 0.13), len * 0.12); }
  ctx.stroke(); ctx.restore();
}
// Cross-section. open(i) 0..1 scales each of the n segments.
function wheel(ctx, x, y, r, rot = 0, sx = 1, sy = 1, open = () => 1, n = 9) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = C.yellow; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.9, 0, TAU); ctx.fillStyle = C.cream; ctx.fill();
  ctx.rotate(rot);
  for (let i = 0; i < n; i++) {
    const k = open(i);
    if (k <= 0) continue;
    ctx.save(); ctx.rotate((i / n) * TAU); ctx.translate(r * 0.1, 0); ctx.scale(k, k);
    const a = (Math.PI / n) * 0.84, R = r * 0.73;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * Math.cos(a), -R * Math.sin(a));
    ctx.arc(0, 0, R, -a, a); ctx.closePath();
    ctx.fillStyle = C.pulp; ctx.strokeStyle = C.pulp; ctx.lineJoin = 'round'; ctx.lineWidth = r * 0.05; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = C.yellow; ctx.lineWidth = r * 0.022; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const [p, q, l] of [[0.45, -0.3, 0.16], [0.62, 0.25, 0.2], [0.82, -0.35, 0.1], [0.3, 0.1, 0.12]]) {
      const an = q * a; ctx.moveTo(p * R * Math.cos(an), p * R * Math.sin(an)); ctx.lineTo((p + l) * R * Math.cos(an), (p + l) * R * Math.sin(an));
    }
    ctx.stroke(); ctx.restore();
  }
  ctx.restore();
}
function drop(ctx, x, y, r, stretch = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1 / Math.sqrt(stretch), stretch);
  ctx.beginPath(); ctx.moveTo(0, -1.9 * r);
  ctx.bezierCurveTo(0.25 * r, -1.2 * r, r, -0.7 * r, r, 0); ctx.arc(0, 0, r, 0, Math.PI);
  ctx.bezierCurveTo(-r, -0.7 * r, -0.25 * r, -1.2 * r, 0, -1.9 * r);
  ctx.fillStyle = C.juice; ctx.fill();
  ctx.strokeStyle = C.cream; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.62, Math.PI * 0.6, Math.PI * 0.95); ctx.stroke();
  ctx.restore();
}
// Ballistic droplets thrown up by a landing at (x, y) on beat u0.
function splash(ctx, u, u0, x, y, n, power, color, seed) {
  const t = (u - u0) * 0.5;
  if (t <= 0 || t > 0.75) return;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + ((i + 0.5) / n - 0.5) * 1.9 + (hash01(i, seed) - 0.5) * 0.25, v = power * (0.65 + 0.5 * hash01(i, seed + 5));
    const r = (12 + 15 * hash01(i, seed + 9)) * (1 - E.inCubic(t / 0.75));
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * v * t, y + Math.sin(a) * v * t + 2100 * t * t, r, 0, TAU); ctx.fill();
  }
}
// One word, centred, sized to width; letters spring up from the baseline.
function word(ctx, str, base, maxW, maxSize, color, u, u0, stag = 0.05) {
  const size = fitSize(ctx, str, 400, F, maxW, maxSize), f = font(size, 400, F), L = layout(ctx, str, f);
  L.glyphs.forEach((g, i) => {
    const k = springU(u, u0 + i * stag, SPRING.bouncy);
    glyph(ctx, g.ch, CX - L.width / 2 + g.cx, base, f, color, lerp(1.25, 1, k), k);
  });
}

// ---------------------------------------------------------------- the Lİ / MON / ATA lockup (S1 + end)
let LOCK = null;
const LR = 0.4, LBIG = 2.15;   // lemon radius in cap heights, and its growth before the cut
function lockup(ctx) {
  if (LOCK) return LOCK;
  const size = fitSize(ctx, 'MON', 400, F, 930, 600), f = font(size, 400, F);
  const cap = layout(ctx, 'M', f).asc, gap = cap * 0.13, x0 = (W - layout(ctx, 'MON', f).width) / 2;
  const row = (str) => { const L = layout(ctx, str, f); return L.glyphs.map((g) => ({ ...g, x: x0 + g.cx })); };
  const ata = layout(ctx, 'ATA', f), k = layout(ctx, 'MON', f).width / ata.width;
  LOCK = { size, f, cap, step: cap + gap, x0, li: row('Lİ'), mon: row('MON'), ata: ata.glyphs.map((g) => ({ ...g, x: x0 + g.cx * k })), k };
  return LOCK;
}

// ---------------------------------------------------------------- S1 bouncing lemon   (u 0..4)
function sceneLemon(ctx, u) {
  fill(ctx, C.green);
  const L = lockup(ctx), b1 = 930, b2 = b1 + L.step, r = L.cap * LR;
  const top = (b) => b - L.cap;
  const l = L.li[0], i = L.li[1], [m, o, n] = L.mon;
  const slot = [o.x, b2 - L.cap / 2];
  const idot = L.cap * 0.24;   // the dot on İ stands above cap height
  const stops = [[0, l.x, top(b1) - r], [0.5, i.x, top(b1) - idot - r], [1, m.x, top(b2) - r], [1.5, n.x, top(b2) - r], [2, ...slot]];
  const glyphs = [[l, b1, 0], [i, b1, 0.5], [m, b2, 1], [n, b2, 1.5]];
  const out = E.inCubic(prog(u, 3.35, 3.9));
  glyphs.forEach(([g, b, h], j) => {
    const q = 0.3 * wobble(u - h, 1.7, 4) * (u >= h ? 1 : 0) + 0.07 * wobble(u - 2, 1.8, 4);
    const away = out * (j % 2 ? 1 : -1) * 900;
    glyph(ctx, g.ch, g.x + away, b, L.f, C.cream, 1 + q * 0.55, 1 - q, 0.002 * away * 0.4);
  });
  // lemon: parabolic hops between stops, then out of the slot toward the knife
  let x, y, rot, sq = 0, rr = r;
  if (u < 2) {
    const k = Math.min(3, Math.floor(u / 0.5)), a = stops[k], b = stops[k + 1], p = (u - a[0]) / 0.5;
    x = lerp(a[1], b[1], p); y = lerp(a[2], b[2], p) - 4 * p * (1 - p) * [300, 330, 300, 420][k];
    rot = -1.1 + (k + p) * TAU / 4;
    sq = 0.34 * Math.exp(-p * 9) - 0.12 * Math.sin(Math.PI * p);
  } else {
    [x, y] = slot; rot = -1.1 + TAU + 0.25 * ring(u - 2, 1.2, 2.5);
    sq = 0.3 * wobble(u - 2, 1.8, 3.6);
    sq += 0.28 * M.bump(u, 3, 0.3);                                   // crouch
    const j = E.outCubic(prog(u, 3.05, 3.9));
    x = lerp(x, CX, j); y = lerp(y, 960, j) - 260 * Math.sin(Math.PI * j) * (1 - j);
    rr = r * lerp(1, LBIG, j); rot += j * (TAU + 0.55); sq -= 0.18 * Math.sin(Math.PI * j);
  }
  if (u < 4) lemon(ctx, x, y, rr, rot, 1 + sq * 0.7, 1 - sq);
}

// ---------------------------------------------------------------- S2 cut + squeeze   (u 4..8.4)
const SQ = 7;
function sceneCut(ctx, u) {
  fill(ctx, C.green);
  const k = springU(u, 3.97, { stiffness: 210, damping: 19 });
  ctx.save(); ctx.beginPath(); ctx.arc(CX, 960, Math.max(1, k * 1300), 0, TAU); ctx.clip(); fill(ctx, C.coral); ctx.restore();
  const squeeze = 0.05 * wobble(u - 5, 2, 4) + 0.05 * wobble(u - 6, 2, 4) + 0.17 * M.bump(u, SQ + 0.15, 0.55) - 0.05 * ring(u - SQ - 0.6, 2, 4);
  const rot = springKeys(u, [[4, -0.6], [5, 0.1], [6, 0.8], [7, 1.15]], SPRING.bouncy);
  const r = lerp(250, 610, k);
  wheel(ctx, CX, 940, r, rot, 1 - squeeze * 0.9, 1 + squeeze * 0.75, (i) => springU(u, 3.93 + i * 0.045, SPRING.bouncy));
  // the two halves leave along the cut
  const h = E.outCubic(prog(u, 3.98, 4.9)), ang = -0.62;
  if (h < 1) for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(CX, 960); ctx.rotate(ang); ctx.translate(s * 60 * h, s * (24 + 1500 * h)); ctx.rotate(s * h * 1.1);
    ctx.beginPath(); ctx.rect(-900, s < 0 ? -900 : 0, 1800, 900); ctx.clip();
    ctx.rotate(-ang); lemon(ctx, 0, 0, lockup(ctx).cap * LR * LBIG, -0.55);
    ctx.restore();
  }
  const s = prog(u, 3.95, 4.1), e = prog(u, 4.05, 4.45);
  if (e < 1) {
    ctx.save(); ctx.translate(CX, 960); ctx.rotate(ang); ctx.fillStyle = C.cream;
    const x0 = lerp(-1300, 1300, E.outCubic(e)), x1 = lerp(-1300, 1300, s), th = 26 * (1 - e);
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo((x0 + x1) / 2, -th); ctx.lineTo(x1, 0); ctx.lineTo((x0 + x1) / 2, th); ctx.fill(); ctx.restore();
  }
  if (u >= 4.85) word(ctx, 'TAZE', 910, 900, 460, C.green, u, 4.85);
  if (u >= 5.85) word(ctx, 'TAZE', 1270, 900, 460, C.green, u, 5.85);
  // juice squeezed out at the sides
  for (let i = 0; i < 7; i++) {
    const a = 0.25 + (i / 6) * (Math.PI - 0.5), t = (u - SQ - 0.05 * (i % 3)) * 0.5;
    if (i === 3 || t <= 0) continue;
    drop(ctx, CX + Math.cos(a) * (590 + 420 * t), 940 + Math.sin(a) * (600 + 420 * t) + 1500 * t * t, 26 * E.outCubic(clamp(t * 6)), 1.15);
  }
}

// ---------------------------------------------------------------- S3 the glass   (u 7.4..20)
const G = { top: 740, bot: 1440, wt: 262, wb: 200, r: 54 };
const gw = (y) => lerp(G.wt, G.wb, (y - G.top) / (G.bot - G.top));
const LAND = 8.5;
const LAYERS = [[-9, C.sky, null, 0], [9, C.blue, 'SU', 9], [11, C.pink, 'ŞEKER', 11], [13, C.coral, 'BUZ', 13], [15, C.mint, 'NANE', 15], [17, C.sky, null, 17]];
const INK = { SU: C.cream, 'ŞEKER': C.cream, BUZ: C.cream, NANE: C.cream };
const FALLS = [   // [beat, kind, x offset, resting depth under the surface, rotation]
  [11, 'sugar', -110, 200, 0.5], [11.5, 'sugar', 90, 260, -0.4], [12, 'sugar', -10, 180, 0.9],
  [13, 'ice', -112, 62, -0.25], [13.5, 'ice', 106, 72, 0.3], [14, 'ice', -6, 190, 0.12],
  [15, 'mint', -70, -8, -2.5], [15.5, 'mint', 40, -14, -0.7],
];
function level(u) {
  let v = 0.10 * springU(u, LAND, SPRING.gentle);
  v += 0.62 * E.inOutSine(prog(u, 9.2, 10.9));
  for (const f of FALLS) v += (f[1] === 'ice' ? 0.03 : 0.008) * springU(u, f[0], SPRING.snappy);
  return Math.max(0, v - 0.83 * E.inOutSine(prog(u, 17.1, 19.5)));
}
function glassPath(ctx, inset = 0) {
  const t = G.top, b = G.bot - inset, a = G.wt - inset, c = G.wb - inset, r = G.r - inset * 0.6;
  ctx.beginPath(); ctx.moveTo(-a, t);
  ctx.lineTo(-c - 6, b - r); ctx.quadraticCurveTo(-c, b, -c + r, b); ctx.lineTo(c - r, b); ctx.quadraticCurveTo(c, b, c + 6, b - r); ctx.lineTo(a, t);
}
function item(ctx, kind, x, y, rot, s = 1) {
  if (s <= 0.01) return;
  ctx.save(); ctx.translate(x, y);
  if (kind === 'mint') {
    ctx.scale(s, s); leaf(ctx, 0, 0, 190, rot, C.leaf); leaf(ctx, 0, 0, 150, rot + 0.75, '#27B06B');
  } else {
    ctx.rotate(rot); ctx.scale(s, s);
    const a = kind === 'ice' ? 158 : 84;
    rrect(ctx, -a / 2, -a / 2, a, a, kind === 'ice' ? 34 : 14);
    ctx.fillStyle = kind === 'ice' ? 'rgba(236,250,255,.72)' : '#FFFFFF'; ctx.fill();
    if (kind === 'ice') {
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 9; ctx.stroke();
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-a * 0.27, -a * 0.02); ctx.lineTo(-a * 0.27, -a * 0.27); ctx.lineTo(-a * 0.05, -a * 0.27); ctx.lineWidth = 11; ctx.stroke();
    } else { ctx.fillStyle = '#F3DCE6'; ctx.fillRect(-a / 2 + 12, a / 2 - 22, a - 24, 9); }
  }
  ctx.restore();
}
function glass(ctx, u) {
  const inner = 20, floor = G.bot - inner, v = level(u);
  const surf = floor - v * (floor - G.top);
  const drain = E.inOutSine(prog(u, 17.1, 19.5));
  // agitation: every landing sloshes the surface; pouring and drinking keep it moving
  let amp = 5 + 12 * M.bump(u, 10, 1.1) + 10 * M.bump(u, 18.3, 1.3), slosh = 0;
  for (const [b, k] of [[LAND, 0.6], ...FALLS.map((f) => [f[0], f[1] === 'ice' ? 1 : 0.5])]) if (u > b) { amp += 24 * k * Math.exp(-(u - b) * 1.6); slosh += 0.05 * k * ring(u - b, 1.1, 1.5); }
  const wave = (x) => surf + amp * Math.sin(x * 0.017 + u * 5.2) + x * slosh;

  let q = 0;
  for (const b of [LAND, 13, 13.5, 14, 16]) q += (b === LAND ? 0.03 : 0.045) * wobble(u - b, 1.9, 4);
  q -= 0.05 * drain * (1 - prog(u, 19.5, 19.8)) * Math.abs(Math.sin(u * 9));
  const enter = 1;
  ctx.save(); ctx.translate(CX, G.bot); ctx.scale(1 + q * 0.7, (1 - q) * enter); ctx.rotate(0.03 * ring(u - 16, 1.4, 2.5)); ctx.translate(0, -G.bot);

  ctx.fillStyle = 'rgba(0,0,0,.13)'; ctx.beginPath(); ctx.ellipse(0, G.bot + 8, 250, 24, 0, 0, TAU); ctx.fill();
  glassPath(ctx); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.26)'; ctx.fill();

  const pos = FALLS.map(([b, kind, dx, dep, rot], i) => {
    if (u < b - 0.55) return null;
    if (u < b) { const t = (b - u) / 0.55; return { kind, x: dx, y: surf + dep * 0.2 - (surf + 320) * (1 - (1 - t) ** 2), rot: rot + t * 2.2, s: 1, air: true }; }
    const k = springU(u, b, { stiffness: 90, damping: 9 });
    const bob = 7 * Math.sin(u * 2.4 + i * 1.7);
    let y = surf + dep * (0.2 + 0.8 * k) + 130 * ring(u - b, 0.8, 2.4) + bob;
    const half = kind === 'ice' ? 84 : 30;
    // as the level falls the ice comes to rest on the floor, piled up
    const rest = floor - half - (i === 5 ? 132 : 0);
    if (kind !== 'sugar') y = Math.min(y, kind === 'mint' ? floor - 170 - (i - 6) * 40 : rest);
    const s = kind === 'sugar' ? 1 - E.inQuad(prog(u, b + 0.15, b + 1.5)) : 1;
    const wmax = gw(y) - half - 26;
    return { kind, x: clamp(dx, -wmax, wmax), y, rot: rot + 0.09 * Math.sin(u * 1.7 + i) + 0.4 * ring(u - b, 0.9, 2), s, air: false };
  });

  // back half of the straw goes in before the liquid
  const st = springU(u, 15.95, { stiffness: 300, damping: 17 });
  const straw = () => {
    if (u < 15.7) return;
    ctx.save(); ctx.translate(-70, floor - 14 - (1 - st) * 1100); ctx.rotate(0.27 + 0.05 * ring(u - 16, 1.7, 2.5) + 0.02 * drain * Math.sin(u * 14));
    const len = 850, w = 50;
    rrect(ctx, -w / 2, -len, w, len, 16); ctx.fillStyle = C.cream; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = C.coral;
    for (let y = -len - 60; y < 40; y += 108) { ctx.beginPath(); ctx.moveTo(-40, y); ctx.lineTo(40, y - 44); ctx.lineTo(40, y + 10); ctx.lineTo(-40, y + 54); ctx.fill(); }
    ctx.restore(); ctx.restore();
  };

  ctx.save(); glassPath(ctx, inner); ctx.lineTo(G.wt + 400, -900); ctx.lineTo(-G.wt - 400, -900); ctx.closePath(); ctx.clip();
  straw();
  const items = () => pos.forEach((p) => p && !p.air && p.kind !== 'mint' && item(ctx, p.kind, p.x, p.y, p.rot, p.s));
  if (v <= 0.002) items();
  if (v > 0.002) {
    ctx.beginPath(); ctx.moveTo(-320, floor + 40);
    for (let x = -320; x <= 320; x += 16) ctx.lineTo(x, wave(x));
    ctx.lineTo(320, floor + 40); ctx.closePath();
    // water thins the juice, then sugar and lemon settle it to lemonade
    ctx.globalAlpha = 0.93; ctx.fillStyle = C.juice; ctx.fill(); ctx.globalAlpha = 1;
    ctx.save(); ctx.clip(); ctx.globalAlpha = 0.3; straw(); ctx.restore();
    ctx.globalAlpha = 0.8; items(); ctx.globalAlpha = 1;
    ctx.strokeStyle = C.cream; ctx.lineWidth = 12; ctx.beginPath();
    for (let x = -320; x <= 320; x += 16) ctx.lineTo(x, wave(x));
    ctx.stroke();
    // fizz rides up from the floor
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 12; i++) {
      const p = (u * 0.22 + hash01(i, 4)) % 1, y = lerp(floor, surf + 14, p);
      if (v > 0.2) { ctx.beginPath(); ctx.arc((hash01(i, 8) - 0.5) * 340 + 8 * Math.sin(u * 3 + i), y, (4 + 6 * hash01(i, 2)) * Math.sin(Math.PI * p), 0, TAU); ctx.fill(); }
    }
  }
  pos.forEach((p) => p && !p.air && p.kind === 'mint' && item(ctx, p.kind, p.x, p.y, p.rot, p.s));
  ctx.restore();

  // the pour
  const p0 = prog(u, 8.85, 9.15), p1 = E.inQuad(prog(u, 10.75, 11.05));
  if (p0 > 0 && p1 < 1) {
    ctx.fillStyle = '#DDF4FF';
    const y0 = lerp(-900, surf, p1), y1 = lerp(-900, surf + 10, E.inQuad(p0));
    ctx.beginPath(); ctx.moveTo(-34, y0);
    for (let y = y0; y <= y1; y += 30) ctx.lineTo(-30 + 6 * Math.sin(y * 0.02 - u * 14), y);
    ctx.lineTo(-30, y1); ctx.lineTo(30, y1);
    for (let y = y1; y >= y0; y -= 30) ctx.lineTo(30 + 6 * Math.sin(y * 0.023 - u * 13), y);
    ctx.closePath(); ctx.fill();
    if (p0 >= 1) for (let i = 0; i < 6; i++) {
      const c = (u * 2.6 + i / 6) % 1, d = (i % 2 ? 1 : -1) * (30 + 70 * hash01(i, 3));
      ctx.beginPath(); ctx.arc(d * (0.4 + c), surf - 260 * c * (1 - c), 11 * (1 - c), 0, TAU); ctx.fill();
    }
  }
  pos.forEach((p) => p && p.air && item(ctx, p.kind, p.x, p.y, p.rot, p.s));
  ctx.save(); ctx.beginPath(); ctx.rect(-600, -900, 1200, 900 + surf); ctx.clip(); splash(ctx, u, LAND, 0, floor - 20, 7, 620, C.juice, 2); ctx.restore();
  FALLS.forEach((f, i) => splash(ctx, u, f[0], f[2], surf, f[1] === 'ice' ? 9 : 6, f[1] === 'ice' ? 980 : 620, C.juice, 20 + i));

  glassPath(ctx, 6); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.lineWidth = 16; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.moveTo(-gw(840) + 52, 840); ctx.lineTo(-gw(1130) + 52, 1130); ctx.moveTo(-gw(1180) + 52, 1180); ctx.lineTo(-gw(1215) + 52, 1215); ctx.stroke(); ctx.globalAlpha = 1;

  // wheel on the rim
  const wk = springU(u, 16.42, SPRING.bouncy);
  if (wk > 0) wheel(ctx, -G.wt + 4, G.top + 16, 128 * wk, -1.5 * (1 - wk) + 0.25 + 0.08 * Math.sin(u * 2), 1, 1, () => 1, 8);
  ctx.restore();
}
function sceneGlass(ctx, u) {
  LAYERS.forEach(([b, bg, w, w0], i) => {
    if (u < b - 0.12) return;
    ctx.save();
    if (i) {
      const y = 780, R = 1700 * E.outCubic(prog(u, b - 0.12, b + 0.8));
      ctx.beginPath(); ctx.arc(CX, y, Math.max(1, R), 0, TAU); ctx.clip();
    }
    fill(ctx, bg);
    if (w) word(ctx, w, 640, 900, 470, INK[w], u, w0 - 0.12, 0.04);
    ctx.restore();
  });
  if (u >= 17) {   // HÜÜÜP: a letter per half beat, trembling while the straw pulls
    const s = 'HÜÜÜP', size = fitSize(ctx, s, 400, F, 930, 470), f = font(size, 400, F), L = layout(ctx, s, f);
    L.glyphs.forEach((g, i) => {
      const b = 17 + i * 0.5, k = springU(u, b, SPRING.bouncy), on = 1 - prog(u, 19.4, 19.6);
      const pull = i > 0 && i < 4 ? 0.32 * E.inOutSine(prog(u, 17.5 + i * 0.3, 19.4)) * (1 + 0.12 * Math.sin(u * 16 + i)) * on : 0;
      glyph(ctx, g.ch, CX - L.width / 2 + g.cx + 5 * on * Math.sin(u * 31 + i * 2), 590, f, C.green, lerp(1.3, 1, k) * (1 - pull * 0.12), k * (1 + pull));
    });
  }
  glass(ctx, u);
}

// ---------------------------------------------------------------- S2 -> S3: one pan, following the drop
function sceneFollow(ctx, u) {
  const p = E.inOutCubic(prog(u, 7.45, 8.45)), dy = -p * H;
  ctx.save(); ctx.translate(0, dy); sceneCut(ctx, u); ctx.restore();
  if (p > 0) {
    ctx.save(); ctx.translate(0, dy + H);
    ctx.beginPath(); ctx.moveTo(0, H + 10);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 34 * Math.sin(x * 0.0116 + u * 4) - 30);
    ctx.lineTo(W, H + 10); ctx.closePath(); ctx.clip();
    ctx.translate(0, -70); ctx.fillStyle = C.sky; ctx.fillRect(0, 0, W, H + 140); ctx.translate(0, 70);
    glass(ctx, u); ctx.restore();
  }
  const grow = springU(u, SQ, SPRING.gentle), fall = E.inQuad(prog(u, 7.6, LAND));
  if (u > SQ && u < LAND) drop(ctx, CX, lerp(1590, H + G.bot - 40, fall) + dy, 74 * grow, 1 + 0.35 * fall);
}

// ---------------------------------------------------------------- S4 OH BE!   (u 20..22)
function sceneOh(ctx, u) {
  fill(ctx, C.coral);
  const rows = [['OH', 20, 960], ['BE!', 20.5, 1440]];
  ctx.save(); M.shake(ctx, u, 20, 26, 3, 0.2); M.shake(ctx, u, 20.5, 20, 6, 0.2);
  // sun-ray wedges turn behind the type
  ctx.save(); ctx.translate(CX, 900); ctx.rotate(u * 0.22); ctx.fillStyle = '#FF7A52';
  for (let i = 0; i < 10; i++) { ctx.rotate(TAU / 10); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1700, -270); ctx.lineTo(1700, 270); ctx.fill(); }
  ctx.restore();
  rows.forEach(([s, b, base], r) => {
    if (u < b) return;
    const size = fitSize(ctx, s, 400, F, 900, 640), f = font(size, 400, F), L = layout(ctx, s, f);
    L.glyphs.forEach((g, i) => {
      const k = springU(u, b - 0.12 + i * 0.05, { stiffness: 320, damping: 15 }), q = 0.07 * ring(u - 21 - i * 0.06, 1.8, 4) * (u > 21 ? 1 : 0);
      const sc = lerp(1.9, 1, k);
      glyph(ctx, g.ch, CX - L.width / 2 + g.cx, base, f, r ? C.yellow : C.cream, sc * (1 + q), sc * (1 - q), (1 - k) * (i % 2 ? 0.3 : -0.3));
    });
  });
  ctx.restore();
}

// ---------------------------------------------------------------- S5 end card   (u 21.4..28)
function sceneEnd(ctx, u) {
  fill(ctx, C.green);
  const L = lockup(ctx), b1 = 640, b2 = b1 + L.step, b3 = b2 + L.step;
  const beat = (i) => 0.05 * (u > 25 ? ring(u - 25 - i * 0.07, 1.7, 3.5) : 0) + 0.05 * (u > 26 ? ring(u - 26 - i * 0.07, 1.7, 3.5) : 0);
  let idx = 0;
  const put = (g, b, u0, color = C.cream, w = 1) => {
    const i = idx++, k = springU(u, u0, SPRING.bouncy), q = beat(i) + (b < b3 && u > 23 ? 0.09 * wobble(u - 23, 1.8, 4) : 0);
    if (k > 0) glyph(ctx, g.ch, g.x, b, L.f, color, w * lerp(1.3, 1, k) * (1 + q * 0.6), k * (1 - q));
  };
  put(L.li[0], b1, 21.45); put(L.li[1], b1, 21.52);
  put(L.mon[0], b2, 21.6); put(L.mon[2], b2, 21.68);
  const wk = springU(u, 21.62, SPRING.bouncy);
  wheel(ctx, L.mon[1].x, b2 - L.cap / 2, L.cap * 0.53 * wk, springKeys(u, [[22, -2], [22.05, 0], [23, 0.7], [24, 1.4], [25, 2.1], [26, 2.8]], SPRING.bouncy), 1, 1, () => 1, 8);
  // ATA falls in as one weighty row
  L.ata.forEach((g, i) => {
    const b = 23 + i * 0.06, t = clamp((b - u) / 0.5), q = 0.26 * wobble(u - b, 1.8, 4) * (u >= b ? 1 : 0) + beat(i + 5);
    if (t < 1) glyph(ctx, g.ch, g.x, b3 - 1500 * (1 - (1 - t) ** 2), L.f, C.yellow, L.k * (1 + q * 0.5), 1 - q);
  });
  // the glass fills the gap beside Lİ
  const gk = springU(u, 24, SPRING.bouncy);
  if (gk > 0) {
    const s = (L.cap * 1.0) / (G.bot - G.top);
    const x = L.mon[2].x, tilt = 0.12 * ring(u - 24, 1.2, 2);
    ctx.save(); ctx.translate(x, b1); ctx.rotate(tilt); ctx.scale(s * gk, s * gk); ctx.translate(-CX, -G.bot);
    glass(ctx, 16.98 - 0.4 * Math.exp(-(u - 24)) );
    ctx.restore();
  }
  const tag = 'buz gibi, bol naneli', f = font(88, 400, F), T = layout(ctx, tag, f);
  T.glyphs.forEach((g, i) => {
    const k = springU(u, 24.5 + i * 0.025, SPRING.bouncy);
    glyph(ctx, g.ch, CX - T.width / 2 + g.cx, b3 + 130, f, C.cream, k, k);
  });
}
// The giant lemon rolls left to right; what it has passed is the end card.
function sceneRoll(ctx, u) {
  const p = E.inOutSine(prog(u, 21, 22.15)), r = 1150, x = lerp(-1900, W + 1900, p);
  sceneOh(ctx, u);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, clamp(x, 0, W), H); ctx.clip(); sceneEnd(ctx, u); ctx.restore();
  lemon(ctx, x, 960, r, (x - CX) / r + 0.5);
}

M.film({
  fonts: [font(100, 400, F)],
  hits: HITS,
  samples: 8,
  async init() { await document.fonts.load(font(100, 400, F), 'İŞ'); },
  draw(ctx, u) {
    if (u < 3.97) sceneLemon(ctx, u);
    else if (u < 7) sceneCut(ctx, u);
    else if (u < 8.5) sceneFollow(ctx, u);
    else if (u < 20) sceneGlass(ctx, u);
    else if (u < 21) sceneOh(ctx, u);
    else if (u < 22.15) sceneRoll(ctx, u);
    else sceneEnd(ctx, u);
  },
});
