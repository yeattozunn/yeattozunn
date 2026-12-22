// Ortak araçlar: yazı (harf harf, noktaları ayrı), 3B izdüşüm, geçişler, veri yükleme.
import * as M from './lib/motion.js';
import * as opentype from './lib/opentype.js';
export const { W, H, FORMAT, E, clamp, lerp, prog, spring, springU, SPRING, kf, TAU, hash01, noise1, mulberry32, mix } = M;
export const P = FORMAT.portrait, MIN = Math.min(W, H);
export const C = { ink: '#0F1014', paper: '#F4F7F8', ice: '#DCE8EE', verm: '#FF3D14', butter: '#FFC42B', blue: '#16245C', sky: '#7C97FF' };
export const pick = (l, p) => (P ? p : l);
export const ST = pick({ x: 1330, y: 540, r: 440 }, { x: 540, y: 1175, r: 400 });   // sahne merkezi
export const s3 = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const io = (u, a, b, e = E.inOutCubic) => e(prog(u, a, b));

// ---------------------------------------------------------------- veri
export const D = {};
const J = (n) => fetch(`data/${n}.json`).then((r) => r.json());
const B = (n, T) => fetch(`data/${n}.bin`).then((r) => r.arrayBuffer()).then((b) => new T(b));
const I = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
export async function load() {
  const f = FORMAT.name;
  const [perc, xm, xor, spiral, loss, mn, mpos, mimg, boards, attn, prot, diff, cat, mosaic, src] = await Promise.all([
    J('perceptron'), J('xor_meta'), B('xor', Uint8Array), B('spiral', Uint8Array), J('loss'), J('mnist'), B('mnist_pos', Int16Array), B('mnist_img', Uint8Array),
    J('boards'), J('attn'), B('protein', Float32Array), B(`diff_${f}`, Uint8Array), I(`data/cat_${f}.png`), I(`data/mosaic_${f}.jpg`), fetch('film.js').then((r) => r.text())]);
  Object.assign(D, { perc, xm, xor, spiral, loss, mn, mpos, mimg, boards, attn, protXYZ: prot, prot: await J('protein'), diff, cat, mosaic, src });
  await Promise.all([font('black'), font('semi'), font('mono')]);
}

// ---------------------------------------------------------------- yazı
const F = {};
async function font(n) { F[n] = opentype.parse(await fetch(`fonts/${n}.ttf`).then((r) => r.arrayBuffer())); }
const gc = new Map(), lc = new Map();
function glyph(fn, ch) {
  const k = fn + ch; if (gc.has(k)) return gc.get(k);
  const g = F[fn].charToGlyph(ch), em = F[fn].unitsPerEm, cs = []; let cur = null;
  if (g.index === 0) console.error('eksik harf', fn, ch);
  for (const c of g.getPath(0, 0, 1000).commands) { if (c.type === 'M') { cur = []; cs.push(cur); } cur.push(c); }
  const body = new Path2D(), all = new Path2D(), dots = [];
  for (const c of cs) {
    const xs = [], ys = []; c.forEach((q) => { if (q.x !== undefined) { xs.push(q.x); ys.push(q.y); } });
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0;
    const isDot = 'iüöİ?!:.;'.includes(ch) && w < 260 && Math.abs(w - h) < 12;
    if (isDot) dots.push({ x: (x0 + x1) / 2000, y: (y0 + y1) / 2000, r: (w + h) / 4000 });
    for (const p of isDot ? [all] : [all, body]) for (const q of c) {
      if (q.type === 'M') p.moveTo(q.x / 1000, q.y / 1000); else if (q.type === 'L') p.lineTo(q.x / 1000, q.y / 1000);
      else if (q.type === 'Q') p.quadraticCurveTo(q.x1 / 1000, q.y1 / 1000, q.x / 1000, q.y / 1000);
      else if (q.type === 'C') p.bezierCurveTo(q.x1 / 1000, q.y1 / 1000, q.x2 / 1000, q.y2 / 1000, q.x / 1000, q.y / 1000); else p.closePath();
    }
  }
  const o = { ch, body, all, dots, adv: g.advanceWidth / em, g }; gc.set(k, o); return o;
}
// em biriminde dizgi: [{g, x}], toplam genişlik
export function shape(str, fn = 'black', track = -0.02) {
  const k = `${fn}|${track}|${str}`; if (lc.has(k)) return lc.get(k);
  let x = 0, prev = null; const gs = [];
  for (const ch of str) { const g = glyph(fn, ch); if (prev) x += F[fn].getKerningValue(prev.g, g.g) / F[fn].unitsPerEm + track; gs.push({ g, x }); x += g.adv; prev = g; }
  const o = { gs, w: x }; lc.set(k, o); return o;
}
export const fit = (str, w, max, fn, tr) => Math.min(max, w / shape(str, fn, tr).w);
export function put(ctx, g, x, y, size, color, { sx = 1, sy = 1, rot = 0, body = false, stroke = 0 } = {}) {
  ctx.save(); ctx.translate(x + g.adv * size / 2, y); if (rot) ctx.rotate(rot); ctx.scale(size * sx, size * sy); ctx.translate(-g.adv / 2, 0);
  ctx.fillStyle = color; ctx.fill(body ? g.body : g.all); ctx.restore();
}
// Bir satır yazı. Harfler satır maskesinin altından yayla çıkar, u1'de yukarı kaçar.
export function say(ctx, u, str, x, y, size, color, { fn = 'black', u0 = -9, u1 = 1e9, align = 'l', stag = 0.035, track = -0.02, cfg = SPRING.snappy, from = 1, body = false } = {}) {
  const L = shape(str, fn, track); if (u < u0 || u > u1 + 0.5 + L.gs.length * 0.02) return x;
  const x0 = align === 'c' ? x - L.w * size / 2 : align === 'r' ? x - L.w * size : x;
  const moving = u < u0 + 2.2 + L.gs.length * stag || u > u1;
  ctx.save(); if (moving) { ctx.beginPath(); ctx.rect(x0 - size, y - size * 1.02, L.w * size + size * 2, size * 1.32); ctx.clip(); }
  L.gs.forEach(({ g, x: gx }, i) => {
    const k = springU(u, u0 + i * stag, cfg), o = E.inCubic(prog(u, u1 + i * 0.018, u1 + 0.38 + i * 0.018));
    if (k <= 0 || o >= 1) return;
    put(ctx, g, x0 + gx * size, y + (1 - k) * size * 1.35 * from - o * size * 1.4, size, color, { body });
  });
  ctx.restore(); return x0;
}
// Bölüm başlığı: yıl, başlık, alt yazı. Yatayda sol sütun, dikeyde üst blok.
export function head(ctx, u, u0, u1, year, title, sub, col, { subCol, su = 1.2, tu = 0.5, hi } = {}) {
  const x = pick(108, 72), ys = pick(280, 236);
  let y = pick(330, 392); say(ctx, u, year, x - ys * 0.03, y, ys, hi || col, { u0, u1, stag: 0.06, cfg: { stiffness: 260, damping: 19 } });
  const ts = pick(108, 100); y += ts * 1.12;
  title.forEach((t, i) => { say(ctx, u, t, x, y, fit(t, pick(745, 936), ts), col, { u0: u0 + tu + i * 0.2, u1: u1 + 0.04, stag: 0.025 }); y += ts * 1.0; });
  subs(ctx, u, u0 + su, u1 + 0.08, sub, subCol || col, y - ts * 1.0);
}
export const subY = (n) => pick(330, 392) + pick(108, 100) * (0.12 + n);
export function subs(ctx, u, u0, u1, lines, col, y) {
  const s = pick(53, 50), x = pick(110, 74); y += s * 1.55;
  (lines || []).forEach((t, i) => { say(ctx, u, t, x, y, fit(t, pick(745, 936), s, 'semi', 0), col, { fn: 'semi', track: 0, u0: u0 + i * 0.18, u1, stag: 0.012 }); y += s * 1.28; });
}

// ---------------------------------------------------------------- şekil + geçiş
export const fill = (ctx, c) => { ctx.fillStyle = c; ctx.fillRect(-4, -4, W + 8, H + 8); };
export function dot(ctx, x, y, r, c, sx = 1, sy = 1, rot = 0) { if (r <= 0.05) return; ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, r * Math.max(sx, 0), r * Math.max(sy, 0), rot, 0, TAU); ctx.fill(); }
export const reach = (x, y) => Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 6;
export function iris(ctx, x, y, r, fn) { if (r <= 0) return; ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); fn(); ctx.restore(); }
// Yarım ton silme: k 0..1, dir = noktaların doluş yönü
export function halftone(ctx, k, c, dir = [0, 1], pitch = 60) {
  if (k <= 0) return; if (k >= 1) { fill(ctx, c); return; }
  ctx.fillStyle = c; ctx.beginPath();
  const nx = Math.ceil(W / pitch) + 1, ny = Math.ceil(H / pitch) + 1, L = Math.abs(dir[0]) + Math.abs(dir[1]);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const a = dir[0] >= 0 ? i / nx : 1 - i / nx, b = dir[1] >= 0 ? j / ny : 1 - j / ny;
    const q = (Math.abs(dir[0]) * a + Math.abs(dir[1]) * b) / L, r = pitch * 0.74 * s3(k * 1.9 - q * 0.9);
    if (r > 0.3) { const x = (i - 0.5) * pitch, y = (j - 0.5) * pitch; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
  }
  ctx.fill();
}

// ---------------------------------------------------------------- 3B
// y yukarı. yaw/pitch radyan; f: piksel odak; hedef noktası ekranda (cx, cy)
export function camera({ yaw = 0, pitch = 0.6, dist = 10, f = 1000, cx = W / 2, cy = H / 2, t = [0, 0, 0] }) {
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return (x, y, z) => {
    x -= t[0]; y -= t[1]; z -= t[2];
    const x1 = cyw * x - syw * z, z1 = syw * x + cyw * z, y2 = cp * y - sp * z1, z2 = sp * y + cp * z1, d = dist - z2, k = f / Math.max(d, 0.01);
    return [cx + x1 * k, cy - y2 * k, k, d];
  };
}
export function poly(ctx, pts, c) { ctx.fillStyle = c; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fill(); }
// Yerde yatan daire (pul, taş, gölge)
export function disc(ctx, pr, x, y, z, r, c, n = 28) { const a = []; for (let i = 0; i < n; i++) { const t = i / n * TAU; a.push(pr(x + r * Math.cos(t), y, z + r * Math.sin(t))); } poly(ctx, a, c); }
export function coin(ctx, pr, x, y, z, r, h, top, side) {
  const n = 28, A = [], T = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, cx = x + r * Math.cos(t), cz = z + r * Math.sin(t); A.push(pr(cx, y, cz)); T.push(pr(cx, y + h, cz)); }
  // yan yüz: alt ve üst çemberin dış kabuğu
  ctx.fillStyle = side; ctx.beginPath(); for (let i = 0; i < n; i++) { const j = (i + 1) % n; ctx.moveTo(A[i][0], A[i][1]); ctx.lineTo(A[j][0], A[j][1]); ctx.lineTo(T[j][0], T[j][1]); ctx.lineTo(T[i][0], T[i][1]); ctx.closePath(); } ctx.fill(); ctx.strokeStyle = side; ctx.lineWidth = 1; ctx.stroke();
  poly(ctx, A, side); poly(ctx, T, top);
}
