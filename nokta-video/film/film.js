// NOKTA. Yapay zekânın 76 yılı, tek bir nokta. Her kare zamanın saf bir işlevidir: seek(t).
import * as M from './lib/motion.js';
import * as X from './engine.js';
const { W, H, C, D, E, P, MIN, ST, pick, clamp, lerp, prog, springU, SPRING, kf, TAU, hash01, noise1, mulberry32, mix, s3, io,
  shape, fit, put, say, head, subs, subY, fill, dot, reach, iris, halftone, camera, poly, disc, coin } = X;
const S = {};                      // init'te bir kez hesaplanan, sonra değişmeyen yerleşimler
const T0 = 10;                     // sorunun noktasının yere değdiği vuruş

// ================================================================ 0-10  soru
const Q = { lines: pick(['Makineler', 'düşünebilir mi?'], ['Makineler', 'düşünebilir', 'mi?']), end: pick(['Son noktayı', 'kim koyacak?'], ['Son noktayı', 'kim', 'koyacak?']) };
function layQ(lines, y0) {
  const size = Math.min(...lines.map((l) => fit(l, pick(1640, 936), pick(270, 270)))), lh = size * 1.02, x = pick(130, 72), out = [];
  lines.forEach((l, i) => shape(l).gs.forEach(({ g, x: gx }, j) => out.push({ g, x: x + gx * size, y: y0 + i * lh, i, j, n: out.length })));
  const q = out[out.length - 1], d = q.g.dots[0];
  return { size, gs: out, hero: { x: q.x + d.x * size, y: q.y + d.y * size, r: d.r * size } };
}
const ZOOM0 = () => (0.60 * MIN) / S.q.hero.r;
function heroCam(ctx, h, z) { // z=1: olduğu gibi; büyük z: nokta ekranın ortasında devleşir
  const m = Math.log(z) / Math.log(ZOOM0()), cx = lerp(h.x, W / 2, clamp(m * 1.6)), cy = lerp(h.y, H / 2, clamp(m * 1.6));
  ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-h.x, -h.y);
}
function sceneQuestion(ctx, u) {
  fill(ctx, C.ink); const q = S.q, sz = q.size, wordAt = pick([1.0, 2.0], [1.0, 2.0, 3.0]);
  const z = Math.exp(Math.log(ZOOM0()) * (1 - E.bezier(0.45, 0, 0.1, 1)(prog(u, -0.1, 3.3))));
  ctx.save(); heroCam(ctx, q.hero, z);
  const fallT = (g) => 8.35 + hash01(g.n, 4) * 0.7;
  for (const g of q.gs) {
    const mi = !P && g.i === 1 && g.j >= 12, u0 = mi ? 3.0 + (g.j - 12) * 0.08 : wordAt[g.i] + g.j * 0.05, k = springU(u, u0, SPRING.bouncy); if (k <= 0) continue;
    const isQ = g.g.ch === '?', f = Math.max(0, u - fallT(g)), fy = 0.5 * 2300 * (f * 0.5) ** 2;
    put(ctx, g.g, g.x, g.y + (1 - k) * sz * 0.5 + fy, sz, C.paper, { sx: k, sy: k, rot: (hash01(g.n, 5) - 0.5) * f * 1.6, body: true });
    if (isQ) continue;
    g.g.dots.forEach((d, di) => { // harflerin noktaları: nöron gibi ateşler, sonra düşüp seker
      const n = g.n * 3 + di, x = g.x + d.x * sz, y = g.y + d.y * sz + (1 - k) * sz * 0.5, r = d.r * sz * k;
      const fire = [5, 5.5, 6, 6.5, 7, 7.5].reduce((a, b, i) => (hash01(n * 7 + i, 8) < 0.45 && u >= b ? Math.max(a, Math.exp(-(u - b) * 2.6)) : a), 0);
      const t = Math.max(0, (u - 8 - hash01(n, 9) * 0.25) * 0.5), floor = H - r, h = floor - y, tf = Math.sqrt(2 * h / 3000); let yy = y, sq = 0;
      if (t > 0) { if (t < tf) yy = y + 1500 * t * t; else { const b = t - tf, v = 3000 * tf * 0.55, T = 2 * v / 3000; yy = b < T ? floor - (v * b - 1500 * b * b) : floor; sq = 0.4 * Math.exp(-b * 14); } }
      dot(ctx, x, yy, r * (1 + fire * 0.35), mix(C.paper, C.verm, Math.max(fire, 0)), 1 + sq, 1 - sq);
    });
  }
  ctx.restore();
  say(ctx, u, 'Alan Turing, 1950', pick(138, 78), pick(880, 1240), pick(46, 50), C.ice, { fn: 'semi', track: 0, u0: 4.5, u1: 8, stag: 0.015 });
  // kahraman nokta
  const pull = E.inBack(prog(u, 7.9, 8.9), 2.2), fall = E.inQuad(prog(u, 8.6, T0)), dst = S.p0;
  const x = lerp(q.hero.x, dst.x, io(u, 8.3, T0, E.inOutSine)), y = lerp(q.hero.y - pull * 30 - Math.sin(prog(u, 8.3, 9.3) * Math.PI) * pick(260, 200), dst.y, fall);
  ctx.save(); heroCam(ctx, q.hero, z); const st = prog(u, 9, T0) * 0.25; dot(ctx, x, y, q.hero.r, C.verm, 1 - st, 1 + st); ctx.restore();
}

// ================================================================ 10-24  1958 perceptron
const G = { n: 20, size: pick(640, 620), cx: ST.x, cy: pick(455, 1100) }; G.p = G.size / G.n; G.lab = G.cy + G.size / 2 + pick(170, 175); G.dx = pick(190, 220);
const trial = (k) => S.trials[k];
function scenePerceptron(ctx, u) {
  fill(ctx, C.butter); const pd = D.perc; let k = -1; while (k < 49 && u >= trial(k + 1)) k++;
  const gap = k < 0 ? 1 : (trial(k + 1) ?? 22) - trial(k), ph = k < 0 ? 0 : clamp((u - trial(k)) / gap), learn = k < 0 ? 0 : s3(prog(ph, 0.45, 0.9));
  const w0 = pd.w[Math.max(k, 0)], w1 = pd.w[Math.max(k, 0) + 1], card = k >= 0 ? pd.x[k] : null, wrong = k >= 0 && !pd.ok[k];
  const jolt = wrong && ph > 0.4 ? 14 * Math.exp(-(ph - 0.4) * gap * 7) * Math.sin(u * 50) : 0;
  const ox = G.cx - G.size / 2 + jolt, oy = G.cy - G.size / 2;
  for (let j = 0; j < 20; j++) for (let i = 0; i < 20; i++) {
    const n = j * 20 + i, x = ox + (i + 0.5) * G.p, y = oy + (j + 0.5) * G.p, dd = Math.hypot(i - 9.5, j - 9.5), a = springU(u, T0 + dd * 0.055, SPRING.bouncy); if (a <= 0) continue;
    const lit = card && card[n] === '1' ? springU(u, trial(k) + hash01(n, k) * 0.12 * gap, SPRING.snappy) * (1 - prog(ph, 0.86, 1) * (gap > 0.3 ? 1 : 0)) : 0;
    if (lit > 0) dot(ctx, x, y, G.p * 0.5 * lit * a, C.paper);
    const w = lerp(w0[n], w1[n], learn), show = s3(prog(u, 11.6, 12.8)), r = lerp(0.17, 0.10 + 0.36 * Math.sqrt(Math.abs(w)), show);
    dot(ctx, x, y, G.p * r * a, w > 0 ? C.ink : mix(C.ink, C.verm, show));
  }
  // cevap: nokta "sol" ya da "sağ" sözcüğünün üstüne konar
  const ls = pick(118, 130), ans = (q) => (q < 0 ? 0 : (pd.ok[q] ? pd.y[q] : -pd.y[q])), side = k < 0 ? 0 : lerp(ans(k - 1), ans(k), springU(u, trial(k) + gap * 0.18, { stiffness: 420, damping: 26 }));
  say(ctx, u, 'sol', G.cx - G.dx, G.lab, ls, ans(k) < 0 ? C.verm : C.ink, { align: 'c', u0: 12, u1: 22.4 }); say(ctx, u, 'sağ', G.cx + G.dx, G.lab, ls, C.ink, { align: 'c', u0: 12.2, u1: 22.4 });
  const r0 = S.q.hero.r, up = io(u, T0, 11.6, E.inOutCubic), hr = lerp(r0 * (1 + 0.5 * M.wobble(u - T0, 1.6, 3)), 21, up), ly = G.lab - ls * 0.78 - 26, hop = k >= 0 ? Math.sin(prog(ph, 0.18, 0.5) * Math.PI) * (ans(k) !== ans(k - 1) ? 34 : 16) * Math.min(1, gap * 2) : 0;
  if (u < 22.6) dot(ctx, lerp(S.p0.x, G.cx + side * G.dx, up), lerp(S.p0.y, ly, up) - Math.sin(up * Math.PI) * -40 - hop, hr * (1 - prog(u, 22.3, 22.6)), C.verm);
  head(ctx, u, 10.6, 22.5, '1958', ['Perceptron'], [], C.ink);
  subs(ctx, u, 11.8, 18.2, ['400 fotosel, tek soru:', 'işaret solda mı, sağda mı?'], C.ink, subY(1)); subs(ctx, u, 18.5, 22.5, ['Kimse kural yazmadı.', 'Deneyerek öğrendi.'], C.ink, subY(1));
  if (k >= 0) { const s = pick(45, 47), y = subY(1) + 236; if (!P) { say(ctx, u, `Deneme ${k + 1}/50`, 110, y, s, C.ink, { fn: 'semi', track: 0, u0: 12.8, u1: 22.5 }); } else say(ctx, u, `Deneme ${k + 1}/50`, 1008, 380, 50, C.ink, { fn: 'semi', track: 0, align: 'r', u0: 12.8, u1: 22.5 }); }
}

// ================================================================ 24-36  1961 Daisy Bell
const SY = [[0, 'Dai'], [1.5, 'sy,'], [3, 'Dai'], [4.5, 'sy,'], [6, 'give'], [6.5, 'me'], [7, 'your'], [7.5, 'an'], [8.5, 'swer'], [9, 'do']];
const DL = pick([['Daisy, Daisy,', [0, 1, 2, 3]], ['give me your answer do', [4, 5, 6, 7, 8, 9]]], [['Daisy, Daisy,', [0, 1, 2, 3]], ['give me your', [4, 5, 6]], ['answer do', [7, 8, 9]]]);
function layDaisy() {
  const x0 = pick(108, 72), size = pick(132, 138), out = []; let y = pick(770, 800);
  for (const [str, ids] of DL) {
    const L = shape(str), gs = L.gs; let gi = 0;
    for (const id of ids) { const syl = SY[id][1], a = gi, n = syl.length; while (gs[gi] && gi < a + n) gi++; const x1 = gs[a].x, last = gs[gi - 1], x2 = last.x + last.g.adv; out.push({ u: 24 + SY[id][0], x: x0 + (x1 + x2) / 2 * size, y, gs: gs.slice(a, gi).map((q) => ({ g: q.g, x: x0 + q.x * size })), top: syl.match(/[iktdlhbD]/) ? 0.80 : 0.60 }); while (gs[gi] && gs[gi].g.ch === ' ') gi++; }
    y += size * pick(1.3, 1.24);
  }
  return { size, syl: out };
}
function sceneDaisy(ctx, u) {
  fill(ctx, C.verm); const L = S.daisy, R = pick(470, 440), fx = pick(1430, 540), fy = pick(410, 1610);
  // papatya: Vogel sarmalı, taç yapraklar cos zarfı. Her hecede bir halka daha açılır.
  let grow = 0.0; L.syl.forEach((s, i) => { grow += springU(u, s.u, SPRING.gentle) * (i === 0 ? 0.16 : i < 9 ? 0.066 : 0.33); });
  const rot = (u - 24) * 0.05, pulse = L.syl.reduce((a, s) => a + (u >= s.u ? 0.05 * Math.exp(-(u - s.u) * 5) : 0), 0);
  const N = 1500, bloom = 1 + io(u, 33, 36, E.inOutSine) * 0.12;
  for (let i = N - 1; i >= 0; i--) {
    const q = Math.sqrt((i + 0.5) / N), a = i * 2.399963 + rot; if (q > grow + 0.02) continue;
    const e = 0.30 + 0.70 * Math.pow(Math.abs(Math.cos((a - rot * 1.6) * 6.5)), 0.55), seed = q < 0.27; if (!seed && q > e) continue;
    const k = clamp((grow - q) * 9 + 0.15), rr = R * q * bloom * (1 + pulse * q), r = (seed ? 8.6 : lerp(9, 15, q)) * k * (1 + pulse * 2);
    dot(ctx, fx + rr * Math.cos(a), fy + rr * Math.sin(a), r, seed ? C.butter : C.paper);
  }
  const dark = '#8E1604';
  L.syl.forEach((s, i) => { const on = u >= s.u, k = on ? Math.exp(-(u - s.u) * 5) : 0, dl = (L.syl[9].y - s.y) / L.size * 0.16, o = E.inBack(prog(u, 34.6 + dl, 35.3 + dl), 1.2), inn = springU(u, 23.6 + i * 0.03, SPRING.gentle);
    s.gs.forEach((q) => put(ctx, q.g, q.x, s.y + 0.10 * L.size * k + o * H * 0.7 + (1 - inn) * 60, L.size, on ? C.paper : dark, { sy: 1 - 0.16 * k, sx: 1 + 0.06 * k })); });
  { const b = S.ball(u); if (u < 34.9) dot(ctx, b.x, b.y, 30, C.butter, 1 + b.sq, 1 - b.sq); }
  head(ctx, u, 24.6, 34.4, '1961', ['Bir bilgisayar', 'ilk kez şarkı söyledi.'], [], C.ink);
  // top
  const b = S.ball(u); const big = E.inCubic(prog(u, 34.9, 36)); if (big > 0) dot(ctx, b.x, b.y, lerp(30, reach(b.x, b.y), big), C.butter);
}
function makeBall() {
  const s = S.daisy.syl.map((q) => ({ u: q.u, x: q.x, y: q.y - q.top * S.daisy.size - 34 })), last = { u: 36, x: W / 2, y: H * 0.42 };
  const pts = [...s, last];
  return (u) => { if (u <= pts[0].u) return { ...pts[0], sq: 0 }; let i = 0; while (i < pts.length - 2 && u >= pts[i + 1].u) i++; const a = pts[i], b = pts[i + 1], t = clamp((u - a.u) / (b.u - a.u)), h = i === pts.length - 2 ? 330 : 46 + 62 * (b.u - a.u);
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - 4 * h * t * (1 - t), sq: 0.35 * Math.exp(-(u - a.u) * 14) }; };
}

// ================================================================ 36-52  1969 tek çizgi, sonra kış
const FS = ST.r / 1.62;   // sınıflandırma düzleminin ölçeği (px/birim)
const CL = { a: C.ink, b: C.verm };
function sceneXor(ctx, u) {
  fill(ctx, C.butter); const xm = D.xm, sn = [38, 39, 40, 41];
  const angs = [0.25, 1.05, 1.9, 2.75, 3.6], ang = angs.slice(1).reduce((a, v, i) => a + (v - angs[i]) * springU(u, sn[i], { stiffness: 230, damping: 15 }), angs[0]), nx = Math.cos(ang), ny = Math.sin(ang);
  const off = 0.22 * Math.sin(ang * 2.3), cur = (u < 38 ? -1 : Math.floor(u - 38));
  const ln = springU(u, 37.5, SPRING.snappy), brk = Math.max(0, u - 41.7), fr = io(u, 41.8, 42.8);
  if (ln > 0) for (const s of [-1, 1]) { ctx.save(); ctx.translate(ST.x + nx * off * FS, ST.y + ny * off * FS + brk * brk * 900); ctx.rotate(ang + Math.PI / 2 + s * brk * 0.5); ctx.fillStyle = C.ink; const L = ST.r * 1.12 * ln; ctx.beginPath(); ctx.roundRect(s < 0 ? -L : -8, -9, L + 8, 18, 9); ctx.fill(); ctx.restore(); }
  xm.x.forEach(([x, y], i) => { const c = Math.floor(i / 14), k = springU(u, 35.7 + c * 0.5 + (i % 14) * 0.02, SPRING.bouncy); if (k <= 0) return;
    const px = ST.x + x * FS, py = ST.y + y * FS, side = x * nx + y * ny > off ? 1 : -1, bad = u >= 38 && side !== xm.y[i], b = bad && cur >= 0 ? Math.exp(-(u - 38 - cur) * 3) : 0;
    const sh = bad ? 9 * b * Math.sin(u * 60 + i) : 0; dot(ctx, px + sh, py, 21 * k * (1 + b * 0.5), xm.y[i] > 0 ? CL.a : CL.b); if (bad && u < 42) dot(ctx, px + sh, py, 10 * k * (1 + b * 0.5), C.butter); });
  head(ctx, u, 36.4, 41.3, '1969', ['Tek çizgi', 'yetmedi.'], ['Bu dört kümeyi ayıramıyordu.', 'En iyi çizgi bile %25 yanılıyor.'], C.ink);
}
const KW = { str: 'KIŞ', size: 0, x: 0, y: 0 };
function bakeSnow() {
  KW.size = fit('KIŞ', pick(1420, 936), 900); KW.w = shape('KIŞ').w * KW.size; KW.x = W / 2 - KW.w / 2; KW.y = pick(790, 1130);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true });
  shape('KIŞ').gs.forEach(({ g, x }) => put(c, g, KW.x + x * KW.size, KW.y, KW.size, '#fff')); const a = c.getImageData(0, 0, W, H).data;
  const q = 4, nx = Math.ceil(W / q), top = new Float32Array(nx).fill(H + 10), gr = new Float32Array(nx).fill(H + 6);
  for (let i = 0; i < nx; i++) for (let y = 0; y < H; y++) if (a[(y * W + Math.min(W - 1, i * q)) * 4 + 3] > 128) { top[i] = y; break; }
  const base = top.slice(), r = mulberry32(74), F = [], N = pick(4200, 3800);
  for (let k = 0; k < N; k++) { // her tane düşer, komşu çukura kayar, yüzeyi yükseltir
    const onG = r() < 0.42, h = onG ? gr : top; let i = Math.floor(r() * nx); const x0 = i, R = 3 + r() * 4.5;
    if (!onG && base[i] > H) { k -= 0; continue; }
    for (let s = 0; s < 10; s++) { const L = i > 0 ? h[i - 1] : -1, Rr = i < nx - 1 ? h[i + 1] : -1; if (L > h[i] + 5 && L >= Rr && (onG || base[i - 1] < H)) i--; else if (Rr > h[i] + 5 && (onG || base[i + 1] < H)) i++; else break; }
    const y = h[i] - R * 0.35; for (let d = -2; d <= 2; d++) if (h[i + d] !== undefined && (onG || base[i + d] < H)) h[i + d] -= R * 0.55 * (1 - Math.abs(d) / 3);
    F.push({ x0: x0 * q, x: i * q, y, R, t: 44.6 + (k / N) * 5.6, v: 300 + r() * 160, ph: r() * 6 });
  }
  return F;
}
function farSnow(ctx, u, sink) {
  for (let i = 0; i < 420; i++) { const z = 0.35 + hash01(i, 2) * 1.0, sp = 260 * z, y = ((hash01(i, 3) * (H + 200) + (u - 42) * 0.5 * sp) % (H + 200)) - 100 - sink * 300 * z, x = hash01(i, 4) * W + 34 * Math.sin(u * 0.7 * z + i), a = prog(u, 41.8, 43); dot(ctx, x, y, 3.2 * z * a, z > 0.9 ? '#9FB0D6' : '#4A5C9C'); }
}
function sceneWinter(ctx, u) {
  fill(ctx, C.blue); const sink = E.inCubic(prog(u, 50.6, 52.2)), cam = sink * H * 0.95; farSnow(ctx, u, sink);
  ctx.save(); ctx.translate(0, cam);
  shape('KIŞ').gs.forEach(({ g, x }, i) => { const u0 = 44 + i * 1.0, t = E.inQuad(prog(u, u0 - 0.55, u0)), q = u >= u0 ? 0.10 * M.wobble(u - u0, 1.3, 4) : 0; if (u < u0 - 0.55) return; ctx.save(); ctx.translate(0, KW.y); ctx.scale(1, 1 - q); ctx.translate(0, -KW.y); put(ctx, g, KW.x + x * KW.size, KW.y - (1 - t) * (KW.y + 80), KW.size, C.ice); ctx.restore(); });
  const lay = [];
  for (const f of S.snow) { const dt = (f.t - u) * 0.5; if (dt > 4) continue; const y = dt > 0 ? f.y - f.v * dt : f.y, k = dt > 0 ? clamp(dt * 2) : 0; if (y < -20 - cam) continue; dot(ctx, lerp(f.x, f.x0 + 26 * Math.sin(dt * 2 + f.ph), k) - dt * f.v * 0.22 * (dt > 0), y, f.R, C.paper); }
  ctx.restore();
  const t = pick(['Vaatler tutmadı, ödenekler kesildi.'], ['Vaatler tutmadı,', 'ödenekler kesildi.']); t.forEach((q, i) => say(ctx, u, q, KW.x + pick(26, 0), pick(925, 1420) + i * 100, fit(q, pick(850, 900), pick(62, 84)), C.butter, { u0: 46.6 + i * 0.3, u1: 50.2, stag: 0.02 }));
}

// ================================================================ 52-66  1986 hatadan öğrenmek
function lossAt(w, b) { const L = D.loss, n = L.n, fx = clamp((w - L.w[0]) / (L.w[1] - L.w[0])) * (n - 1.001), fy = clamp((b - L.b[0]) / (L.b[1] - L.b[0])) * (n - 1.001), i = Math.floor(fx), j = Math.floor(fy), a = fx - i, c = fy - j, z = (I, K) => L.z[K * n + I]; return lerp(lerp(z(i, j), z(i + 1, j), a), lerp(z(i, j + 1), z(i + 1, j + 1), a), c); }
const TX = (w) => (w - 3) * 1.25, TZ = (b) => (b - 0.4) * 1.45, HT = 2.3;
function pathAt(u) { const q = Math.pow(prog(u, 54, 59), 1.35) * 300, i = Math.min(398, Math.floor(q)), a = D.loss.path[i], b = D.loss.path[i + 1], f = Math.min(1, q - i); return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), q]; }
function sceneTerrain(ctx, u) {
  fill(ctx, C.blue); const L = D.loss, n = L.n, rise = E.outCubic(prog(u, 51.6, 53.8)), up = E.inOutCubic(prog(u, 58.2, 60)), [bw, bb, q] = pathAt(u);
  const hh = HT * rise * (1 - up * 0.9), foc = io(u, 53.4, 55.5), pr = camera({ yaw: lerp(-0.62, 0.16, io(u, 51, 59.5, E.inOutSine)) * (1 - up), pitch: lerp(lerp(0.12, 0.62, rise) + 0.34 * io(u, 54, 56.5, E.inOutSine), Math.PI / 2, up), dist: lerp(lerp(18, 13.6, io(u, 52, 57.5)), 15, up), f: pick(1500, 1330), cx: pick(lerp(1230, ST.x, up), lerp(560, ST.x, up)), cy: pick(620, 1270), t: [TX(bw) * 0.6 * foc * (1 - up), 0.4, TZ(bb) * 0.6 * foc * (1 - up)] });
  const st = 1, ball = pr(TX(bw), lossAt(bw, bb) * hh, TZ(bb)); let ballRow = Math.floor((bb - L.b[0]) / (L.b[1] - L.b[0]) * (n - 1)), drawn = false;
  const drop = E.inQuad(prog(u, 53, 54)), hero = () => { if (u < 53) return; const r = ball[2] * 0.22, y = ball[1] - r - (1 - drop) * 900;
    // geçtiği yol
    ctx.strokeStyle = C.verm; ctx.lineWidth = ball[2] * 0.075; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= q; i++) { const a = L.path[i], p = pr(TX(a[0]), lossAt(a[0], a[1]) * hh + 0.03, TZ(a[1])); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } if (q > 0) ctx.stroke(); dot(ctx, ball[0], y, r, C.verm); };
  for (let j = 0; j < n; j += st) { const b = L.b[0] + (L.b[1] - L.b[0]) * j / (n - 1), row = [];
    for (let i = 0; i < n; i += st) { const w = L.w[0] + (L.w[1] - L.w[0]) * i / (n - 1), z = L.z[j * n + i]; row.push([...pr(TX(w), z * hh, TZ(b)), z]); }
    if (up < 0.5) { ctx.fillStyle = C.blue; ctx.beginPath(); row.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.lineTo(row[row.length - 1][0], H + 900); ctx.lineTo(row[0][0], H + 900); ctx.fill(); }
    for (const p of row) { if (p[0] < -8 || p[0] > W + 8 || p[1] < -8 || p[1] > H + 8) continue; const v = clamp(p[4] / 1.35), fog = clamp(1.5 - p[3] / 22); dot(ctx, p[0], p[1], p[2] * lerp(0.016, 0.037, v) * lerp(1.1, 1, rise) * (P ? s3((p[1] - 790) / 170) : lerp(1, s3((p[0] - 690) / 260), rise)), mix(C.blue, C.ice, clamp((0.30 + 0.75 * v) * fog + (1 - rise) * 0.5))); }
    if (!drawn && j >= ballRow + 1) { hero(); drawn = true; } }
  if (!drawn) hero(); else if (drop < 1) hero();
}
function field(F, nF, k, x, y) { const n = 96, e = D.xm.ext, fx = clamp((x + e) / (2 * e)) * (n - 1.001), fy = clamp((y + e) / (2 * e)) * (n - 1.001), i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, kk = clamp(k, 0, nF - 1.001), s = Math.floor(kk), t = kk - s;
  const g = (q) => { const o = q * 9216 + j * n + i; return lerp(lerp(F[o], F[o + 1], a), lerp(F[o + n], F[o + n + 1], a), b); }; return lerp(g(s), g(s + 1), t) / 255; }
function sceneBend(ctx, u) {
  const open = io(u, 59.2, 60.4, E.inOutCubic), th = io(u, 58.6, 60.2); if (th < 1) { sceneTerrain(ctx, u); halftone(ctx, th, C.ice, [0.3, -1]); } else fill(ctx, C.ice);
  const sp = u >= 62.5, F = sp ? D.spiral : D.xor, nF = D.xm.n[sp ? 1 : 0], k = sp ? E.outQuad(prog(u, 62.7, 65)) * (nF - 1) : s3(prog(u, 60, 61.9)) * (nF - 1);
  const sq = E.inOutCubic(prog(u, 65, 66)), pitch = lerp(20, 2 * ST.r / 8, sq), R = ST.r * open, pop = sp ? springU(u, 62.5, SPRING.bouncy) : 1, m = Math.ceil(ST.r / pitch);
  const ca = mix(C.ice, C.ink, 0.55), cb = mix(C.ice, C.verm, 0.62);
  ctx.save(); ctx.beginPath(); const rr = lerp(R, 0, sq); ctx.roundRect(ST.x - R, ST.y - R, 2 * R, 2 * R, Math.max(rr, 0.01)); ctx.clip(); fill(ctx, C.paper);
  for (let j = -m; j < m; j++) for (let i = -m; i < m; i++) { const px = (i + 0.5) * pitch, py = (j + 0.5) * pitch; if (px * px + py * py > (R + 200 * sq + pitch) ** 2) continue; const v = field(F, nF, k, px / FS, py / FS), d = Math.abs(v - 0.5) * 2;
    if (sq > 0) { const chk = (((i + j) % 2) + 2) % 2, s = pitch * lerp(0.9 * (0.25 + 0.75 * d), 1.02, sq), c = mix(v > 0.5 ? ca : cb, chk ? C.blue : C.ice, sq); ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(ST.x + px - s / 2, ST.y + py - s / 2, s, s, (s / 2) * (1 - sq)); ctx.fill(); } else dot(ctx, ST.x + px, ST.y + py, pitch * 0.5 * (0.18 + 0.78 * d), v > 0.5 ? ca : cb); }
  if (sq < 0.3 && k > 0.2) { // karar sınırı: eş yükselti
    ctx.strokeStyle = C.ink; ctx.lineWidth = 11 * (1 - sq / 0.3); ctx.lineCap = 'round'; ctx.beginPath(); const N = 72, h = 2 * ST.r / N, V = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) V.push(field(F, nF, k, (i * h - ST.r) / FS, (j * h - ST.r) / FS) - 0.5);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = V[j * (N + 1) + i], b = V[j * (N + 1) + i + 1], c = V[(j + 1) * (N + 1) + i + 1], d = V[(j + 1) * (N + 1) + i], x = ST.x - ST.r + i * h, y = ST.y - ST.r + j * h, p = []; if ((a > 0) !== (b > 0)) p.push([x + h * a / (a - b), y]); if ((b > 0) !== (c > 0)) p.push([x + h, y + h * b / (b - c)]); if ((d > 0) !== (c > 0)) p.push([x + h * d / (d - c), y + h]); if ((a > 0) !== (d > 0)) p.push([x, y + h * a / (a - d)]); for (let q = 0; q + 1 < p.length; q += 2) { ctx.moveTo(...p[q]); ctx.lineTo(...p[q + 1]); } }
    ctx.stroke(); }
  const out = 1 - prog(u, 64.9, 65.3), pt = (x, y, c, i) => { const a = (sp ? springU(u, 62.5 + i * 0.004, SPRING.bouncy) : springU(u, 59.6 + i * 0.006, SPRING.bouncy) * (1 - prog(u, 62.2, 62.5))) * out; dot(ctx, ST.x + x * FS, ST.y + y * FS, (sp ? 13 : 20) * a, C.paper); dot(ctx, ST.x + x * FS, ST.y + y * FS, (sp ? 9 : 15) * a, c > 0 ? CL.a : CL.b); };
  if (!sp) D.xm.x.forEach(([x, y], i) => pt(x, y, D.xm.y[i], i)); else D.xm.s.forEach(([x, y], i) => pt(x, y, D.xm.sy[i], i % 90)); ctx.restore();
  head(ctx, u, 59.9, 65.2, '1986', ['Çizgi', 'büküldü.'], [], C.ink, { hi: C.ink, su: 0.8 });
  subs(ctx, u, 60.8, 62.4, ['1969’da çözemediği', 'dört küme, çözüldü.'], C.ink, subY(2)); subs(ctx, u, 62.8, 65.2, ['Sonra istediği', 'her şekle girdi.'], C.ink, subY(2));
}

// ================================================================ 66-76  1997 satranç
const GL = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const plyU = (k) => (k >= 36 ? 73.5 : 67.3 + 5.2 * Math.pow(k / 35, 0.86));
function bakeChess() { const B = D.boards, sq = (f) => { const a = new Array(64).fill(null); let r = 7, c = 0; for (const ch of f) { if (ch === '/') { r--; c = 0; } else if (/\d/.test(ch)) c += +ch; else { a[r * 8 + c] = ch; c++; } } return a; }; return B.fen.map(sq); }
function sceneChess(ctx, u) {
  fill(ctx, C.ink); const fr = S.chess, B = D.boards; let k = -1; while (k < 36 && u >= plyU(k + 1)) k++;
  const tilt = io(u, 66, 68.2), end = io(u, 72.8, 73.6), f = pick(1500, 1500), d0 = f * 8 / (2 * ST.r);
  const pr = camera({ yaw: lerp(0, -0.5, tilt) + (u - 66) * 0.035 * tilt - end * 0.15, pitch: lerp(Math.PI / 2, 0.80, tilt), dist: lerp(lerp(d0, pick(17.5, 16.4), tilt), pick(12.4, 12.6), end), f, cx: ST.x + pick(44, 0) * tilt + pick(40, 0) * end, cy: ST.y + 10 * tilt + pick(0, 40) * end, t: [lerp(0, -0.9, end), 0, lerp(0, 0.9, end)] });
  const edge = 0.34 * tilt, q = (x, y, z) => pr(x, y, z); poly(ctx, [q(-4 - edge, -0.02, -4 - edge), q(4 + edge, -0.02, -4 - edge), q(4 + edge, -0.02, 4 + edge), q(-4 - edge, -0.02, 4 + edge)], C.butter);
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) poly(ctx, [pr(c - 4, 0, 3 - r), pr(c - 3, 0, 3 - r), pr(c - 3, 0, 4 - r), pr(c - 4, 0, 4 - r)], (r + c) % 2 ? C.ice : C.blue);
  const L = []; const st = fr[Math.max(0, k)], mv = k >= 0 ? B.mv[k] : null, gap = k >= 0 && k < 36 ? plyU(k + 1) - plyU(k) : 1, mp = k >= 0 ? prog(u, plyU(k), plyU(k) + Math.min(0.34, gap * 0.9)) : 0;
  for (let i = 0; i < 64; i++) { const ch = st[i]; if (!ch) continue; let x = (i % 8) - 3.5, z = 3.5 - Math.floor(i / 8), y = 0, hero = k === 36 && i === mv[0], fly = 0;
    if (mv && i === mv[0]) { const e = E.inOutCubic(mp), tx = (mv[1] % 8) - 3.5, tz = 3.5 - Math.floor(mv[1] / 8); x = lerp(x, tx, e); z = lerp(z, tz, e); y = Math.sin(mp * Math.PI) * (hero ? 1.6 : 0.5); }
    if (mv && i === mv[1] && mp > 0.75) { fly = (mp - 0.75) * 4; if (fly >= 1) continue; }
    const a = springU(u, 66.1 + ((i % 8) + Math.floor(i / 8)) * 0.05, SPRING.bouncy); L.push({ x, y, z, ch, hero, a: a * (1 - fly), i }); }
  if (k === 36 || k >= 0 && mp >= 1) { /* konum: hamle bitti, taş zaten hedefte çizildi */ }
  L.sort((a, b) => pr(b.x, 0, b.z)[3] - pr(a.x, 0, a.z)[3]);
  for (const o of L) { if (o.a <= 0) continue; const white = o.ch === o.ch.toUpperCase(), top = o.hero ? C.verm : white ? C.paper : C.ink, side = o.hero ? '#A81E05' : white ? '#9FB2C4' : '#3C4260', h = 0.24 * tilt * o.a; let y = o.y; const res = !white && o.ch === 'k' && u > 74.4 ? E.outBounce(prog(u, 74.4, 75.2)) : 0;
    if (y > 0.02) disc(ctx, pr, o.x, 0.005, o.z, 0.36, 'rgba(8,10,20,.45)');
    if (res > 0) { ctx.save(); const p = pr(o.x, 0, o.z); ctx.translate(p[0], p[1]); ctx.rotate(res * 1.35); ctx.translate(-p[0] + res * p[2] * 0.1, -p[1] - res * p[2] * 0.25); }
    coin(ctx, pr, o.x, y, o.z, 0.40 * o.a, h, top, side); if (!white && !o.hero) { const p = pr(o.x, y + h, o.z); }
    const c = pr(o.x, y + h, o.z), ax = pr(o.x + 0.1, y + h, o.z), az = pr(o.x, y + h, o.z + 0.1); ctx.save(); ctx.transform((ax[0] - c[0]) * 10, (ax[1] - c[1]) * 10, (az[0] - c[0]) * 10, (az[1] - c[1]) * 10, c[0], c[1]); ctx.scale(0.01 * o.a, 0.01 * o.a); ctx.font = '62px "DejaVu Sans"'; ctx.textAlign = 'center'; ctx.fillStyle = o.hero ? C.paper : white ? C.ink : C.paper; ctx.fillText(GL[o.ch.toLowerCase()], 0, 23); ctx.restore(); if (res > 0) ctx.restore(); }
  head(ctx, u, 66.3, 75.3, '1997', ['Dünya şampiyonu', '19 hamlede yenildi.'], ['Deep Blue, Kasparov’a karşı.', 'Saniyede 200 milyon konum.'], C.paper, { hi: C.paper });
  const nm = k < 0 ? '' : `${Math.floor(k / 2) + 1}. ${B.san[k].replace('O-O', '0-0')}`; if (k >= 0) { const s = pick(76, 80), w = shape(nm).w * s, x = pick(110, 1008 - w), y = pick(930, 380); if (!P) { ctx.fillStyle = k === 36 ? C.verm : C.butter; ctx.beginPath(); ctx.roundRect(x, y - s * 0.95, w + 56, s * 1.36, s * 0.68); ctx.fill(); X.say(ctx, u, nm, x + 28, y, s, k === 36 ? C.paper : C.ink, {}); } else X.say(ctx, u, nm, x, y, s, k === 36 ? C.verm : C.butter, {}); }
  // son taş ekranı doldurur
  const g = E.inCubic(prog(u, 74.9, 76)), p = pr((B.mv[36][1] % 8) - 3.5, 0.2, 3.5 - Math.floor(B.mv[36][1] / 8)); if (g > 0) dot(ctx, p[0], p[1], p[2] * 0.36 + g * reach(p[0], p[1]), C.verm);
}

// ================================================================ 76-90  2012 görmek
const ZG = pick(17, 13);
function bakeDigits() {
  const n = D.mn.n, s = 84, cv = document.createElement('canvas'), nc = 40; cv.width = nc * s; cv.height = Math.ceil(n / nc) * s * 3; const c = cv.getContext('2d'), cols = [C.paper, C.ink, C.butter];
  const rows = Math.ceil(n / nc); for (let q = 0; q < 3; q++) for (let i = 0; i < n; i++) for (let y = 2; y < 26; y += 2) for (let x = 2; x < 26; x += 2) { const v = (D.mimg[i * 784 + y * 28 + x] + D.mimg[i * 784 + y * 28 + x + 1] + D.mimg[i * 784 + (y + 1) * 28 + x] + D.mimg[i * 784 + (y + 1) * 28 + x + 1]) / 1020; if (v > 0.12) dot(c, (i % nc) * s + x * 3 + 3, (Math.floor(i / nc) + q * rows) * s + y * 3 + 3, 3.6 * Math.sqrt(v), cols[q]); }
  const m = D.mn, f = m.y.findIndex((y, i) => y === 5 && i > 30), R = mulberry32(2012), rnd = Array.from({ length: n }, () => { const z = 2 * R() - 1, a = R() * TAU, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), z, q * Math.sin(a)]; }); rnd[f] = [0.05, 0.02, 0.999];
  const last = m.snaps - 1, cen = Array.from({ length: 10 }, () => [0, 0, 0]); m.y.forEach((y, i) => { for (let a = 0; a < 3; a++) cen[y][a] += D.mpos[(last * n + i) * 3 + a] / 32000; }); cen.forEach((c) => { const l = Math.hypot(...c); c.forEach((v, a) => (c[a] = v / l)); });
  return { cv, s, nc, rows, f, rnd, cen };
}
function sceneSee(ctx, u) {
  fill(ctx, C.verm); const g = S.dig, m = D.mn, n = m.n, k = Math.pow(prog(u, 81, 86.5), 1.15) * (m.snaps - 1), s0 = Math.min(m.snaps - 2, Math.floor(k)), f = k - s0, chaos = 1 - io(u, 80.4, 81.6), im = E.inCubic(prog(u, 88.6, 89.8));
  const z = Math.exp(Math.log(ZG) * (1 - io(u, 78.4, 81, E.inOutCubic))), yaw = (u - 78.4) * 0.085 * prog(u, 78.4, 80) * 1.4 + io(u, 87.5, 90) * 1.5, cy = Math.cos(yaw), sy = Math.sin(yaw), R = ST.r * 0.97 * (1 - im), cx = lerp(W / 2, ST.x, z > 1 ? 1 - Math.log(z) / Math.log(ZG) : 1), c0 = lerp(H / 2, ST.y, z > 1 ? 1 - Math.log(z) / Math.log(ZG) : 1);
  const A = [], pos = (i) => { let v = [0, 1, 2].map((a) => lerp(D.mpos[(s0 * n + i) * 3 + a], D.mpos[((s0 + 1) * n + i) * 3 + a], f) / 32000); if (chaos > 0) v = v.map((q, a) => lerp(q, g.rnd[i][a], chaos)); const l = Math.hypot(...v) || 1; v = v.map((q) => q / l); return [cy * v[0] + sy * v[2], v[1], -sy * v[0] + cy * v[2]]; };
  for (let i = 0; i < n; i++) { const p = pos(i); A.push([p[0], p[1], p[2], i]); } A.sort((a, b) => a[2] - b[2]);
  const fp = pos(g.f), ff = (z - 1) / (ZG - 1), big = MIN * 0.62;
  for (const [x, y, d, i] of A) { const per = 1 / (1.9 - 0.5 * d) * 1.4, sz = lerp(26, 70, (d + 1) / 2) * z * (1 - im * 0.8), X0 = cx + (x * per * R - fp[0] * R * ff) * z, Y0 = c0 - (y * per * R - fp[1] * R * ff) * z; if (X0 < -sz || X0 > W + sz || Y0 < -sz || Y0 > H + sz) continue;
    const a = i === g.f ? 1 : prog(u, 78.2, 79.6); if (a <= 0) continue;
    if (sz > 130) { const cc = sz / 28, st = i === g.f ? 1 : 2; for (let yy = 0; yy < 28; yy += st) for (let xx = 0; xx < 28; xx += st) { const v = D.mimg[i * 784 + yy * 28 + xx] / 255, w = i === g.f ? springU(u, 75.75 + (xx + yy) * 0.022, SPRING.snappy) : a, bx = X0 + (xx - 13.5) * cc, by = Y0 + (yy - 13.5) * cc; if (v > 0.05) dot(ctx, bx, by, cc * st * 0.5 * Math.sqrt(v) * w * 0.96, C.paper); else if (i === g.f && sz > 300) dot(ctx, bx, by, cc * 0.08 * w, '#B52206'); } }
    else { const q = [0, 2, 1][m.y[i] % 3], cl = prog(u, 82.5, 84.5), use = cl > hash01(i, 5) ? q : 0; ctx.globalAlpha = a * lerp(0.38, 1, clamp((d + 0.75) / 1.1)); ctx.drawImage(g.cv, (i % g.nc) * g.s, (Math.floor(i / g.nc) + use * g.rows) * g.s, g.s, g.s, X0 - sz / 2, Y0 - sz / 2, sz, sz); ctx.globalAlpha = 1; } }
  if (im > 0) dot(ctx, ST.x, ST.y, 34 * E.outCubic(im) , C.paper);
  // küme adları
  g.cen.forEach((c, y) => { const p = [cy * c[0] + sy * c[2], c[1], -sy * c[0] + cy * c[2]], a = springU(u, 85.6 + y * 0.1, SPRING.bouncy) * clamp(p[2] * 5 - 0.6) * (1 - prog(u, 88.3, 88.7)); if (a <= 0.02) return; const per = 1 / (1.9 - 0.5 * p[2]) * 1.4, x = ST.x + p[0] * per * R, yy = ST.y - p[1] * per * R; dot(ctx, x, yy, 50 * a, C.ink); const L = shape(String(y)); put(ctx, L.gs[0].g, x - L.w * 33 * a, yy + 23 * a, 66 * a, C.paper); });
  head(ctx, u, 80.4, 88.4, '2012', ['Görmeyi', 'öğrendi.'], ['Kural verilmedi.', 'Sadece örnek gösterildi.'], C.ink, { hi: C.ink });
  const ac = Math.round(100 * lerp(m.acc[s0], m.acc[s0 + 1], f)); say(ctx, u, `Doğru bildiği: %${ac}`, pick(110, 74), pick(930, 1690), pick(66, 74), C.paper, { u0: 81, u1: 88.4 });
  if (u < 79) say(ctx, u, 'Bir yığın piksel.', W / 2, pick(1010, 1560), pick(72, 84), C.ink, { align: 'c', u0: 76.4, u1: 78.3 });
}

// ================================================================ 90-102  2016 37. hamle
const goU = (k) => 90.4 + 5.0 * Math.pow(k / 35, 0.9), GU = 98;
function sceneGo(ctx, u) {
  fill(ctx, C.butter); const g = D.boards.go, foc = io(u, 95, 97.8, E.inOutSine), t37 = [g[36][0] - 9, g[36][1] - 9], back = io(u, 98.2, 99.9), lift = E.inCubic(prog(u, 100.9, 102));
  const hit = u >= GU ? Math.exp(-(u - GU) * 3) : 0, shk = u >= GU ? 16 * Math.exp(-(u - GU) * 7) : 0;
  ctx.save(); ctx.translate(shk * noise1(u * 40, 1), shk * noise1(u * 40, 2));
  const pr = camera({ yaw: lerp(0.62, 0.12, io(u, 90, 98, E.inOutSine)) + back * 0.25, pitch: lerp(lerp(0.95, 0.42, foc), 1.0, back), dist: lerp(lerp(35, 14, foc), 36, back), f: pick(1500, 1420), cx: ST.x, cy: ST.y + pick(40, 0), t: [t37[0] * foc * (1 - back), 0, t37[1] * foc * (1 - back)] });
  const wood = '#F2A900', dk = '#B97800'; const e = 10; coinBoard(ctx, pr, e, wood, dk);
  ctx.strokeStyle = C.ink; for (let i = -9; i <= 9; i++) { for (const [a, b] of [[[i, -9], [i, 9]], [[-9, i], [9, i]]]) { const p = pr(a[0], 0, a[1]), q = pr(b[0], 0, b[1]); if (p[3] < 0.5 || q[3] < 0.5) { continue; } ctx.lineWidth = Math.max(1.2, 0.035 * (p[2] + q[2]) / 2); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } }
  for (const i of [-6, 0, 6]) for (const j of [-6, 0, 6]) disc(ctx, pr, i, 0.005, j, 0.11, C.ink, 14);
  const L = []; for (let k = 0; k < 36; k++) { const u0 = goU(k), d = E.inQuad(prog(u, u0 - 0.25, u0)); if (d <= 0) continue; const x = g[k][0] - 9, z = g[k][1] - 9, r = Math.hypot(x - t37[0], z - t37[1]), w = u - GU - r * 0.05; L.push({ x, z, y: (1 - d) * 6 + (w > 0 ? 0.55 * Math.max(0, Math.sin(w * 7)) * Math.exp(-w * 3.4) * Math.exp(-r * 0.10) : 0), b: g[k][2] === 'B' }); }
  const hy = u < GU ? lerp(12, 3.4, io(u, 95.2, 97.4, E.outCubic)) * (1 - E.inCubic(prog(u, 97.62, GU))) : 0.9 * Math.max(0, Math.sin((u - GU) * 9)) * Math.exp(-(u - GU) * 6) ; if (u > 95.2) L.push({ x: t37[0], z: t37[1], y: hy, hero: true });
  // vuruş halkaları
  for (let i = 0; i < 3; i++) { const q = prog(u, GU + i * 0.14, GU + 1.9 + i * 0.14); if (q > 0 && q < 1) { const R = 0.6 + E.outCubic(q) * (9 - i * 2), a = []; for (let j = 0; j <= 60; j++) a.push(pr(t37[0] + R * Math.cos(j / 60 * TAU), 0.01, t37[1] + R * Math.sin(j / 60 * TAU))); ctx.strokeStyle = C.verm; ctx.lineWidth = 16 * (1 - q); ctx.beginPath(); a.forEach((p, j) => (j ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); } }
  L.sort((a, b) => pr(b.x, 0, b.z)[3] - pr(a.x, 0, a.z)[3]);
  for (const o of L) disc(ctx, pr, o.x + 0.12 + o.y * 0.14, 0.01, o.z + 0.10 + o.y * 0.1, 0.46 * clamp(1.1 - o.y * 0.06), 'rgba(90,50,0,.38)');
  for (const o of L) stone(ctx, pr, o.x, o.y, o.z, o.hero ? C.verm : o.b ? C.ink : C.paper, o.hero ? '#A81E05' : o.b ? '#33384C' : '#B9C6D0', o.hero ? '#FF8A6B' : o.b ? '#5A617E' : '#FFFFFF');
  ctx.restore();
  head(ctx, u, 90.6, 95.0, '2016', ['Sıra Go’daydı.'], ['AlphaGo, Lee Sedol’a karşı.', '2. oyun.'], C.ink);
  head(ctx, u, GU + 0.75, 101.2, '37.', ['hamle'], ['Bir insanın bunu oynama', 'ihtimali 10.000’de 1’di.'], C.ink, { hi: C.verm, tu: 0.1, su: 1.0 });
  if (lift > 0) { const p = pr(t37[0], 0.2, t37[1]); const x = lerp(p[0], S.at.o.x, E.inOutCubic(prog(u, 100.9, 102))), y = lerp(p[1], S.at.o.y, E.inOutCubic(prog(u, 100.9, 102))); iris(ctx, x, y, lift * reach(x, y) * 1.05, () => fill(ctx, C.ice)); dot(ctx, x, y, lerp(p[2] * 0.46, 18, lift), C.verm); }
}
function coinBoard(ctx, pr, e, top, side) { const c = [[-e, -e], [e, -e], [e, e], [-e, e]]; const A = c.map(([x, z]) => pr(x, -1.1, z)), T = c.map(([x, z]) => pr(x, 0, z)); if ([...A, ...T].some((p) => p[3] < 0.4)) { fill(ctx, top); return; } const sh = c.map(([x, z]) => pr(x + 1.4, -1.1, z + 1.2)); poly(ctx, sh, '#E0A400'); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; poly(ctx, [A[i], A[j], T[j], T[i]], side); } poly(ctx, T, top); }
function stone(ctx, pr, x, y, z, c, dk, hi) { const p = pr(x, y + 0.17, z), v = pr(x, y + 0.34, z), b = pr(x, y, z), r = p[2] * 0.465, fl = clamp(Math.abs(b[1] - v[1]) / (p[2] * 0.34)), ry = r * lerp(1, 0.46, fl * fl); dot(ctx, p[0], p[1] + ry * 0.10, r, dk, 1, ry / r); dot(ctx, p[0], p[1] - ry * 0.05, r * 0.965, c, 1, ry / r * 0.93); dot(ctx, p[0] - r * 0.34, p[1] - ry * 0.42, r * 0.20, hi, 1.2, 0.55 * ry / r + 0.2, -0.35); }

// ================================================================ 102-114  2017 dikkat
const AW = ['Kedi', 'halıda', 'uyudu', 'çünkü', 'o', 'yorgundu.'];
function layAttn() {
  const o = []; if (!P) { const s = Math.min(112, 1700 / shape('Kedi halıda uyudu çünkü o yumuşaktı.').w), y = 900; let x = 110; for (const w of AW) { const L = shape(w), wd = L.w * s; o.push({ w, x, y, s, cx: x + wd / 2, ty: y - s * 0.86, wd }); x += wd + s * 0.27; } } else { const s = 142; AW.forEach((w, i) => { const y = 830 + i * 158, wd = shape(w).w * s; o.push({ w, x: 72, y, s, cx: 72 + wd + 26, ty: y - s * 0.34, wd }); }); }
  const oo = o[4]; return { w: o, o: P ? { x: oo.cx + 6, y: oo.ty } : { x: oo.cx, y: oo.ty - 20 } };
}
function sceneAttn(ctx, u) {
  fill(ctx, C.ice); const A = D.attn, L = S.at.w, st = [[103.5, 0], [104.5, 1], [105.25, 2], [106, 3], [106.75, 4], [107.5, 5]], sw = 109; let W6 = [0, 0, 0, 0, 0, 0]; const on = prog(u, 103, 103.6);
  for (let i = 0; i < 6; i++) { let v = 0, prev = 0; for (const [b, q] of st) { const t = A.yorgundu[q][i]; v += (t - prev) * springU(u, b, SPRING.gentle); prev = t; } const t2 = A['yumuşaktı'][5][i]; v += (t2 - prev) * springU(u, sw + 0.8, { stiffness: 150, damping: 13 }); W6[i] = v * on; }
  const o = S.at.o, out = E.inBack(prog(u, 112.6, 113.6), 1.4);
  ctx.lineCap = 'round'; L.forEach((w, i) => { if (i === 4) return; const v = clamp(W6[i], 0, 1.1); if (v < 0.004 || out > 0.5) return; const a = Math.max(3, 40 * v) * (1 - prog(u, 112.3, 112.8)); ctx.strokeStyle = mix(C.ice, C.verm, clamp(0.35 + v * 1.4)); ctx.lineWidth = a; ctx.beginPath();
    if (!P) { const y2 = w.ty - 22, h = 90 + Math.abs(w.cx - o.x) * 0.40; ctx.moveTo(o.x, o.y); ctx.bezierCurveTo(o.x, o.y - h, w.cx, y2 - h, w.cx, y2 - a * 0.4); } else { const x2 = w.cx + 8, h = 120 + Math.abs(w.ty - o.y) * 0.62; ctx.moveTo(o.x, o.y); ctx.bezierCurveTo(o.x + h * 1.1, o.y, x2 + h * 0.75, w.ty, x2 + a * 0.4, w.ty); } ctx.stroke();
    // yayda akan noktalar
    });
  L.forEach((w, i) => { const v = clamp(W6[i]), c = i === 4 ? C.verm : mix(C.ink, C.verm, clamp((v - 0.3) * 2)), g = 1 + 0.0 * v, yy = w.y + out * H * 0.8, u0 = 101.95 + i * 0.12;
    if (i < 5) say(ctx, u, w.w, w.x, yy, w.s * g, c, { u0 }); else { say(ctx, u, 'yorgundu.', w.x, yy, w.s, C.ink, { u0, u1: sw - 0.1 }); say(ctx, u, 'yumuşaktı.', w.x, yy, w.s, C.ink, { u0: sw + 0.1 }); } });
  if (u < 112.9) dot(ctx, o.x, o.y, 18 + 8 * Math.exp(-((u - 102) % 1) * 4), C.verm);
  if (P) head(ctx, u, 102.4, 112.2, '2017', ['Dikkat etmeyi öğrendi.'], [], C.ink); else head(ctx, u, 102.4, 112.2, '2017', [], [], C.ink);
  const s = pick(54, 47), ln = (t, i, a, b, c = C.ink) => say(ctx, u, t, pick(790, 74), pick(330, subY(1) + 73), fit(t, pick(1040, 936), s, 'semi', 0), c, { fn: 'semi', track: 0, u0: a, u1: b, stag: 0.012 });
  if (!P) say(ctx, u, 'Dikkat etmeyi öğrendi.', 786, 238, 96, C.ink, { u0: 102.9, u1: 112.2, stag: 0.02 });
  ln('“o” kim? Cümlenin geri kalanına bakıyor.', pick(1, 0), 104, 108.8); ln('Tek kelime değişti, anlam yer değiştirdi.', pick(1, 0), 109.6, 112.2, C.verm);
  if (u > 112.8) { const q = E.inOutCubic(prog(u, 112.8, 114)), x = lerp(o.x, ST.x, q), y = lerp(o.y, ST.y, q), R = lerp(reach(o.x, o.y), 0, E.inOutCubic(prog(u, 112.9, 114))); ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(x, y, Math.max(R, 0.01), 0, TAU, true); ctx.fillStyle = C.ink; ctx.fill('evenodd'); ctx.restore(); dot(ctx, x, y, lerp(18, SC.r0, q), C.verm); }
}

// ================================================================ 114-126  büyüme (ölçekli)
const SC = { box: pick(860, 880), r0: 120, stops: [[1, 114, 'tek nokta'], [400, 116], [6e7, 118.6], [1.5e9, 121.2], [1.75e11, 124]] };
function sceneScale(ctx, u) {
  fill(ctx, C.ink); const ST_ = SC.stops, B0 = SC.box; let side = 1, iq = 0; for (let i = 1; i < ST_.length; i++) { const a = Math.sqrt(ST_[i - 1][0]), b = Math.sqrt(ST_[i][0]), k = E.inOutCubic(prog(u, ST_[i][1] - (i === 1 ? 1.7 : 1.9), ST_[i][1])); if (k > 0) { side = Math.exp(lerp(Math.log(a), Math.log(b), k)); iq = i; } }
  const s = side <= 1 ? SC.r0 / 0.4 : Math.exp(lerp(Math.log(SC.r0 / 0.4), Math.log(B0 / 20), clamp(Math.log(side) / Math.log(20)))) * (side > 20 ? 20 / side : 1), cols = [C.verm, C.butter, C.sky, C.verm, C.ice], cx = ST.x, cy = ST.y, half = side * s / 2;
  // kafes: ekranda aralık daralınca her 2x2 nokta tek noktaya kaynaşır; bir nokta hep 4^L parametredir
  const pm = 23, L = Math.max(0, Math.ceil(Math.log2(pm / s))), p = Math.pow(2, L) * s, mg = L === 0 && p > 2 * pm ? 0 : s3((1 - Math.log2(p / pm) - 0.72) / 0.28), n = side / Math.pow(2, L), m = Math.ceil(n / 2) + 1, h = half + 1, k1 = iq <= 1 ? 1 : 0, pn = iq >= 1 ? Math.sqrt(ST_[iq - 1][0]) * s / 2 : 0;
  const fl = E.inCubic(prog(u, 125.3, 126)); ctx.save(); ctx.translate(cx, cy); if (fl > 0) ctx.scale(P ? 1 - fl * 0.995 : 1 + fl * 0.4, P ? 1 + fl * 0.4 : 1 - fl * 0.995); ctx.translate(-cx, -cy); ctx.translate(fl * (W / 2 - cx), 0);
  if (side <= 1) dot(ctx, cx, cy, s * 0.4, C.verm); else for (let j = -m; j < m; j++) for (let i = -m; i < m; i++) { const gx = (Math.floor(i / 2) * 2 + 1) * p, gy = (Math.floor(j / 2) * 2 + 1) * p, x = lerp((i + 0.5) * p, gx, mg), y = lerp((j + 0.5) * p, gy, mg), e = Math.max(Math.abs(x), Math.abs(y)), ed = s3((h - e) / (p * 0.5) * 2 - 0.55); if (ed <= 0) continue; const inn = e < pn; dot(ctx, cx + x, cy + y, lerp(0.4, 0.8, mg) * p * Math.min(1, ed), iq === 1 ? mix(C.verm, C.butter, prog(u, 114.6, 116)) : inn ? cols[iq - 1] : cols[iq]); }
  ctx.restore();
  const w = springU(u, 124, SPRING.bouncy); if (w > 0) { const pn = Math.sqrt(6e7) * s, q = 1 - prog(u, 125.4, 125.9), ex = cx + pick(-150, 0), ey = cy + pick(250, 250); if (q > 0) { dot(ctx, cx, cy, 34 * w * q, C.ink); dot(ctx, cx, cy, pn * 0.56 * w * q, C.verm); } const t = '2012: şu nokta', fs = 58, tw = shape(t).w * fs; ctx.save(); ctx.translate(cx, cy + 118); ctx.scale(w * q, w * q); ctx.fillStyle = C.verm; ctx.beginPath(); ctx.moveTo(-26, -46); ctx.lineTo(0, -80); ctx.lineTo(26, -46); ctx.fill(); ctx.beginPath(); ctx.roundRect(-tw / 2 - 40, -52, tw + 80, 104, 52); ctx.fill(); ctx.translate(-tw / 2, 20); shape(t).gs.forEach((g) => put(ctx, g.g, g.x * fs, 0, fs, C.paper)); ctx.restore(); }
  const Y = [['1958', '400', 'fotosel'], ['2012', '60 milyon', ''], ['2019', '1,5 milyar', ''], ['2020', '175 milyar', '']], ti = [115.4, 118, 120.6, 123.4], te = [117.4, 120, 122.8, 125.7];
  Y.forEach(([y, n, q], i) => { head(ctx, u, ti[i], te[i], y, [n], [q || 'parametre'], C.paper, { hi: C.paper, su: 0.5, tu: 0.1 }); });
  say(ctx, u, 'Sonra büyüttüler.', pick(110, 74), pick(960, 1730), pick(76, 84), C.butter, { u0: 116.6, u1: 119.6 }); say(ctx, u, 'Sonra yine büyüttüler.', pick(110, 74), pick(960, 1730), pick(76, 84), C.butter, { u0: 120.2, u1: 122.6 }); say(ctx, u, 'Sonra yine.', pick(110, 74), pick(960, 1730), pick(76, 84), C.butter, { u0: 123.2, u1: 125.6 });
}

// ================================================================ 126-136  2020 protein
function sceneProtein(ctx, u) {
  fill(ctx, C.ink); const n = D.prot.n, k = E.inOutSine(prog(u, 126.2, 130.6)) * (D.prot.f - 1.001), a = Math.floor(k), f = k - a, V = []; let R = 0;
  for (let i = 0; i < n; i++) { const p = [0, 1, 2].map((c) => lerp(proteinAt(a, i, c), proteinAt(a + 1, i, c), f)); V.push(p); R = Math.max(R, Math.hypot(...p)); }
  const ext = clamp((R - 40) / 380), out = E.inCubic(prog(u, 134.9, 136)), half = lerp(ST.r * 1.0, pick(W * 0.44, H * 0.40), ext), pr = camera({ yaw: lerp(0.3 + (u - 130) * 0.24, 0, s3(ext * 1.3)), pitch: 0.16 * (1 - ext), dist: 900, f: 900 * half / Math.max(R, 26), cx: lerp(ST.x, W / 2, s3(ext * 1.6)), cy: ST.y });
  const cr = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t), D0 = Math.max(R, 26), rad = Math.max(8, half / Math.max(R, 26) * 1.7), step = lerp(0.12, 1, clamp(ext * 1.5)), it = [];
  for (let q = 0; q < n - 1; q += step) { const i = Math.floor(q), t = q - i, v = [0, 1, 2].map((c) => cr(V[Math.max(0, i - 1)][c], V[i][c], V[i + 1][c], V[Math.min(n - 1, i + 2)][c], t)), p = pr(...v), w = q / n, ap = springU(u, 125.45 + Math.abs(w - 0.5) * 1.6, SPRING.bouncy); if (ap <= 0) continue; const id = Math.round(q * 8), ex = out * (500 + 1500 * hash01(id, 3)), an = hash01(id, 7) * TAU, o = [p[0] + Math.cos(an) * ex, p[1] + Math.sin(an) * ex, rad * ap * p[2] / (900 * half / Math.max(R, 26) / 900), clamp((p[3] - 900) / D0 * 0.55 + 0.5), w]; it.push([p[3], o, 1], [p[3] + 3.2, o, 0]); }
  it.sort((x, y) => y[0] - x[0]); const pal = (w) => (w < 0.36 ? mix(C.verm, C.butter, w / 0.36) : w < 0.62 ? mix(C.butter, C.paper, (w - 0.36) / 0.26) : mix(C.paper, C.sky, (w - 0.62) / 0.38));
  for (const [, [x, y, r, dp, w], top] of it) { if (!top) { dot(ctx, x, y, r + 5, C.ink); continue; } const c = mix(pal(w), C.ink, dp * 0.58 * (1 - ext)); dot(ctx, x, y, r, mix(c, C.ink, 0.28)); dot(ctx, x - r * 0.10, y - r * 0.12, r * 0.80, c); }
  head(ctx, u, 128.8, 134.8, '2020', ['Yaşamın', 'şeklini çözdü.'], ['AlphaFold: 200 milyondan', 'fazla proteinin yapısı.'], C.paper, { hi: C.paper, su: 1.4 });
}
function alignProtein(X) { // açık zincir ekranda düz bir çizgi olsun diye bütün kareleri aynı dönüşle çevir
  const n = D.prot.n, at = (i) => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]], a = at(0), b = at(n - 1), nrm = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); }, cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const d = nrm(b.map((v, i) => v - a[i])), e = nrm(cross(d, [0.3, 0.9, 0.2])), g = cross(d, e), M3 = P ? [e, d, g] : [d, e, g], Y = new Float32Array(X.length); for (let i = 0; i < X.length; i += 3) for (let c = 0; c < 3; c++) Y[i + c] = M3[c][0] * X[i] + M3[c][1] * X[i + 1] + M3[c][2] * X[i + 2]; return Y;
}
const proteinAt = (q, i, c) => S.prot[(q * D.prot.n + i) * 3 + c];

// ================================================================ 136-150  2022
const BALL = pick({ x: 1588, y: 682, r: 128 }, { x: 942, y: 1040, r: 84 });
function sceneImage(ctx, u) {
  const nx = pick(120, 68), ny = pick(68, 120), k = E.inOutSine(prog(u, 137.6, 142.4)) * 46.99, a = Math.floor(k), f = k - a, p = W / nx, DF = D.diff, o0 = a * nx * ny * 3, o1 = o0 + nx * ny * 3, hi = io(u, 142.2, 143.2), zz = Math.exp(Math.log(reach(BALL.x, BALL.y) / BALL.r * 1.5) * E.inCubic(prog(u, 143.6, 145)));
  ctx.save(); const m = prog(zz, 1, 3); ctx.translate(lerp(BALL.x, BALL.x, m), BALL.y); ctx.scale(zz, zz); ctx.translate(-BALL.x, -BALL.y); const push = 1 + 0.04 * prog(u, 141, 145); ctx.translate(BALL.x, BALL.y); ctx.scale(push, push); ctx.translate(-BALL.x, -BALL.y);
  if (hi < 1) { fill(ctx, C.ink); const gr = lerp(0.47, 0.72, io(u, 141.4, 142.4)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = (j * nx + i) * 3, d = Math.hypot(i / nx - 0.5, (j / ny - 0.5)), ap = clamp((u - 135.4 - d * 0.9) * 2.2); if (ap <= 0) continue; const c = [0, 1, 2].map((e) => Math.round(lerp(DF[o0 + q + e], DF[o1 + q + e], f))); ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; ctx.beginPath(); ctx.arc((i + 0.5) * p, (j + 0.5) * (H / ny), p * gr * ap, 0, TAU); ctx.fill(); } }
  if (hi > 0) { ctx.globalAlpha = hi; ctx.drawImage(D.cat, 0, 0, W, H); ctx.globalAlpha = 1; } if (zz > 1.02) dot(ctx, BALL.x, BALL.y, BALL.r * 1.02, `rgba(255,61,20,${E.inCubic(prog(u, 143.9, 144.8))})`); ctx.restore();
  // istem kutusu
  const t = 'halıda uyuyan bir kedi', s = pick(74, 76), L = shape(t), n = Math.floor(clamp((u - 136.3) / 1.5) * t.length), bw = L.w * s + 130, bh = s * 1.75, bx = (W - bw) / 2, by = pick(884, 1420), kk = springU(u, 135.9, SPRING.snappy) * (1 - E.inBack(prog(u, 142.9, 143.5), 1.6)); if (kk > 0) { ctx.save(); ctx.translate(0, (1 - kk) * 330); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, bh / 2); ctx.fill(); L.gs.slice(0, n).forEach((g) => put(ctx, g.g, bx + 52 + g.x * s, by + s * 1.2, s, C.paper)); const cx = n ? L.gs[n - 1].x + L.gs[n - 1].g.adv : 0; dot(ctx, bx + 52 + cx * s + 34, by + s * 0.94, 17 * (n < t.length || Math.floor(u * 2) % 2 ? 1 : 0.35), C.verm); ctx.restore(); }
  say(ctx, u, '2022', pick(104, 65), pick(172, 436), pick(176, 236), C.paper, { u0: 140.6, u1: 143.3, stag: 0.06 }); say(ctx, u, 'Kelimeler görüntü oldu.', pick(560, 72), pick(170, 546), fit('Kelimeler görüntü oldu.', pick(1180, 936), 104), C.paper, { u0: 140.9, u1: 143.3, stag: 0.02 });
}
function sceneDays(ctx, u) {
  fill(ctx, C.verm); const d = clamp(Math.floor(u - 145), 0, 4), cell = pick(68, 72), nx = Math.ceil(W / cell), ny = Math.ceil(H / cell), tot = nx * ny, cx = W / 2, cy = H / 2, out = E.inCubic(prog(u, 149.4, 150.1));
  // beş vuruş = beş gün; balonlar merkezden taşar
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * cell - (nx * cell - W) / 2, y = (j + 0.5) * cell - (ny * cell - H) / 2, r = Math.hypot(x - cx, y - cy) / Math.hypot(cx, cy) + (hash01(j * nx + i, 2) - 0.5) * 0.16, th = [0.34, 0.46, 0.60, 0.78, 1.4]; let b = th.findIndex((q) => r < q); if (b < 0) b = 4; const k = springU(u, 145 + b + hash01(j * nx + i, 6) * 0.3, SPRING.bouncy) * (1 - out); if (k <= 0) continue;
    const w = cell * 0.42 * k; ctx.fillStyle = [C.paper, C.butter, C.paper, C.ink, C.paper][Math.floor(hash01(j * nx + i, 9) * 5)]; ctx.beginPath(); ctx.arc(x, y, w, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - w * 0.95, y + w * 0.98); ctx.lineTo(x - w * 0.98, y + w * 0.1); ctx.lineTo(x - w * 0.1, y + w * 0.95); ctx.fill(); }
  const day = `${d + 1}. gün`, fin = u >= 149, t1 = fin ? '1.000.000' : day, t2 = fin ? 'kişi, beş günde' : 'ChatGPT', s = fit(t1, pick(1300, 900), pick(330, 300)), k = springU(u, 145 + d, { stiffness: 420, damping: 20 }), bw = Math.max(shape(t1).w * s, shape(t2, 'semi', 0).w * 74) + 130, bh = s * 0.7 + 310, b1 = -bh / 2 + 88 + s * 0.7; if (u >= 145 && out < 1) { ctx.save(); ctx.translate(cx, cy); const z = lerp(0.86, 1, k) * (1 - out); ctx.scale(z, z); ctx.fillStyle = C.verm; ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 90); ctx.fill(); ctx.beginPath(); ctx.moveTo(-bw / 2 + 90, bh / 2 - 6); ctx.lineTo(-bw / 2 + 66, bh / 2 + 74); ctx.lineTo(-bw / 2 + 210, bh / 2 - 6); ctx.fill(); const L = shape(t1); L.gs.forEach((g) => put(ctx, g.g, -L.w * s / 2 + g.x * s, b1, s, C.paper)); const Q2 = shape(t2, 'semi', 0); Q2.gs.forEach((g) => put(ctx, g.g, -Q2.w * 37 + g.x * 74, b1 + 132, 74, C.ink)); ctx.restore(); }
}

// ================================================================ 150-166  bugün
//<kod>
function sceneKod(ctx, u) {
  // Şu an okuduğun satırlar, şu an gördüğün kareyi çiziyor.
  const satirlar = S.kod.map((s) => s.metin);
  const yazilan = Math.floor(prog(u, 150.2, 155.4) ** 1.3 * S.kodUzun);
  const uzak = E.inOutCubic(prog(u, 155.6, 159.6));
  const olcek = Math.exp(uzak * Math.log(0.13));
  fill(ctx, C.ink);
  let kalan = yazilan, imlec = [S.kx, S.ky];
  for (let i = 0; i < satirlar.length && kalan > 0; i++) {
    const parca = satirlar[i].slice(0, kalan);
    kalan -= satirlar[i].length + 1;
    imlec = kodSatiri(ctx, S.kod[i], parca, i, olcek, u);
  }
  kaynagiDok(ctx, u, uzak, olcek);
  nokta(ctx, imlec, u);
}
//</kod>
const KS = pick(36, 29), KL = KS * 1.62;
const KW2 = /^(const|let|for|function|return|if|else|new|while|export|import|from)$/;
function bakeKod() {
  const src = D.src, a = src.indexOf('//<kod>') + 8, b = src.indexOf('//</kod>'), wrap = pick(200, 52), out = [];
  for (const l of src.slice(a, b).trimEnd().split('\n')) { if (l.length <= wrap) out.push(l); else { let c = l.lastIndexOf(' ', wrap); out.push(l.slice(0, c)); out.push('      ' + l.slice(c + 1)); } }
  S.kod = out.map((m) => ({ metin: m, r: tok(m) })); S.kodUzun = out.reduce((n, l) => n + l.length + 1, 0); S.kx = pick(110, 60); S.ky = pick(112, 400);
  S.rest = src.replace(/\n+/g, '\n').split('\n').filter((l) => l.trim()).flatMap((l) => l.match(/.{1,110}/g)).map((l) => ({ l, r: null }));
}
function tok(l) { const r = new Array(l.length).fill(C.ice); let m; const c = l.indexOf('//'); const re = /[A-Za-zçğıöşüÇĞİÖŞÜ_]+|\d[\d.]*/g; while ((m = re.exec(l))) { const col = KW2.test(m[0]) ? '#FF7A5C' : /^\d/.test(m[0]) ? C.butter : l[m.index + m[0].length] === '(' ? C.sky : null; if (col) for (let i = 0; i < m[0].length; i++) r[m.index + i] = col; } if (c >= 0) for (let i = c; i < l.length; i++) r[i] = '#7D8AA8'; return r; }
function kodSatiri(ctx, sat, parca, i, z, u) {
  const adv = 0.6 * KS, y = S.ky + i * KL; ctx.save(); kodKamera(ctx, z);
  const L = shape(parca, 'mono', 0); L.gs.forEach((g, j) => { if (g.g.ch !== ' ') put(ctx, g.g, S.kx + g.x * KS, y, KS, sat.r[j]); }); ctx.restore();
  return [S.kx + parca.length * adv + adv * 0.7, y - KS * 0.32];
}
function kodKamera(ctx, z) { const k = Math.log(z) / Math.log(0.13), ax = pick(W * 0.5, W * 0.5), ay = pick(H * 0.5, H * 0.5); ctx.translate(ax * (1 - z) * 1 + 0, ay * (1 - z)); ctx.scale(z, z); }
function kaynagiDok(ctx, u, far, z) {
  if (far <= 0) return; const cw = pick(1900, 1500), ch = 14.2 * KL; ctx.save(); kodKamera(ctx, z); const lh = KL * 0.98, rows = Math.floor(pick(8400, 14800) / lh), col0 = pick(-3.0, -2.6), n = S.rest.length, cw2 = pick(2150, 1500), cols = pick(8, 7);
  // kaynağın tamamı, satır satır: uzaktan her sözcük bir çizgi
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = S.kx + (c - Math.floor(cols / 2)) * cw2, y = S.ky + (r - Math.floor(rows / 2) + 9) * lh; if (c === Math.floor(cols / 2) && y > S.ky - lh * 0.6 && y < S.ky + S.kod.length * KL - lh * 0.4) continue; const ap = clamp((far - 0.02 - Math.hypot((x - S.kx) / 9000, (y - S.ky) / 9000) * 0.5) * 6); if (ap <= 0) continue; const it = S.rest[(c * rows + r * 1 + 7) % n], l = it.l, re = /\S+/g; let m; while ((m = re.exec(l))) { const wx = x + m.index * KS * 0.6; if (wx > x + cw2 - 190) break; const w0 = m[0]; ctx.fillStyle = w0.startsWith('//') ? '#7D8AA8' : KW2.test(w0) ? '#FF7A5C' : /^[\d.,\-()]+$/.test(w0) ? C.butter : w0.includes('(') ? C.sky : '#8FA0B8'; ctx.globalAlpha = ap * 0.9; ctx.fillRect(wx, y - KS * 0.55, Math.min(w0.length * KS * 0.6 - 5, x + cw2 - 190 - wx), KS * 0.5); } }
  ctx.globalAlpha = 1; ctx.restore();
}
function nokta(ctx, [x, y], u) {
  const z = Math.exp(E.inOutCubic(prog(u, 155.6, 159.6)) * Math.log(0.13)), X1 = W * 0.5 * (1 - z) + x * z, Y1 = H * 0.5 * (1 - z) + y * z, bl = u > 155.4 && Math.floor(u * 2) % 2 && u < 156.4 ? 0.4 : 1; dot(ctx, X1, Y1, lerp(17, 12, prog(u, 156, 159)) * bl, C.verm);
}
function sceneToday(ctx, u) {
  sceneKod(ctx, u); const a = [150.4, 155.3], b = [156.6, 161.2];
  const plate = (t, y, u0, u1, s, bg, fg) => { const k = springU(u, u0, SPRING.snappy) * (1 - E.inBack(prog(u, u1, u1 + 0.5), 1.4)); if (k <= 0.01) return; const w = shape(t).w * s, bw = w + s * 1.1, x = pick(W - 110 - bw, (W - bw) / 2); ctx.save(); ctx.translate(x + bw / 2, y); ctx.scale(k, k); ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(-bw / 2, -s * 0.8, bw, s * 1.6, s * 0.8); ctx.fill(); shape(t).gs.forEach((g) => put(ctx, g.g, -w / 2 + g.x * s, s * 0.35, s, fg)); ctx.restore(); };
  plate('Bugün kod yazıyor.', pick(930, 1560), 151, 155.8, pick(96, 92), C.butter, C.ink);
  if (u >= 156.6 && u < 160.2) { const t = pick(['Bu filmi de', 'o yazdı.'], ['Bu filmi de', 'o yazdı.']); t.forEach((q, i) => plateC(ctx, u, q, H / 2 + (i - 0.5) * pick(230, 200), 157 + i * 0.5, 159.7, pick(190, 160))); }
}
function plateC(ctx, u, t, y, u0, u1, s) { const k = springU(u, u0, SPRING.bouncy) * (1 - E.inBack(prog(u, u1, u1 + 0.45), 1.4)); if (k <= 0.01) return; const w = shape(t).w * s, bw = w + s * 0.9; ctx.save(); ctx.translate(W / 2, y); ctx.scale(k, k); ctx.fillStyle = C.verm; ctx.beginPath(); ctx.roundRect(-bw / 2, -s * 0.62, bw, s * 1.22, s * 0.61); ctx.fill(); shape(t).gs.forEach((g) => put(ctx, g.g, -w / 2 + g.x * s, s * 0.33, s, C.paper)); ctx.restore(); }

// filmin bütün kareleri: ilk geçişte işlenir, burada bir daireye dizilir
const MO = { nx: pick(30, 45), ny: pick(30, 20), tw: pick(128, 72), th: pick(72, 128) };
function bakeMosaic() { // hücreler merkezden dışa sıralı; en ortadaki kare bir önceki sahnenin son karesi
  const cw = pick(16, 9), chh = pick(9, 16), R = Math.sqrt(MO.nx * MO.ny * cw * chh / Math.PI) * 1.02, c = []; for (let j = -40; j <= 40; j++) for (let i = -70; i <= 70; i++) { const x = i * cw, y = j * chh, d = Math.hypot(x, y); if (d < R) c.push([x, y, d]); } c.sort((a, b) => a[2] - b[2]); return { c, cw, chh, R };
}
function sceneMosaic(ctx, u) {
  fill(ctx, C.ink); const Z = S.mos, N = MO.nx * MO.ny, m = E.inOutCubic(prog(u, 160, 164)), full = W / Z.cw, small = MIN * 0.47 / Z.R, sh = E.inCubic(prog(u, 164.6, 166)), s = Math.exp(lerp(Math.log(full), Math.log(small), m)) * lerp(1, 60 / (Z.R * small), sh), rot = (u - 160) * 0.05 * m * 0 + sh * 1.2, h = S.e.hero, cx = W / 2, cy = H / 2;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); if (sh > 0) { ctx.beginPath(); ctx.arc(0, 0, Z.R * s * 1.0, 0, TAU); ctx.clip(); }
  const w = Z.cw * s, hh = Z.chh * s; Z.c.forEach(([x, y, d], i) => { const X0 = x * s, Y0 = y * s; if (Math.abs(X0) > W * 0.8 + w || Math.abs(Y0) > H * 0.8 + hh) return; const id = i === 0 ? N - 1 : Math.floor(hash01(i, 21) * (N - 1)); if (i === 0 && w > 260) return; if (D.mosaic) ctx.drawImage(D.mosaic, (id % MO.nx) * MO.tw, Math.floor(id / MO.nx) * MO.th, MO.tw, MO.th, X0 - w / 2, Y0 - hh / 2, w + 0.6, hh + 0.6); else { ctx.fillStyle = [C.verm, C.blue, C.butter, C.ice][i % 4]; ctx.fillRect(X0 - w / 2, Y0 - hh / 2, w, hh); } });
  if (w > 260) { ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -hh / 2, w, hh); ctx.clip(); ctx.scale(w / W, w / W); ctx.translate(-W / 2, -H / 2); sceneToday(ctx, 159.99); ctx.restore(); }
  if (sh > 0) { ctx.globalAlpha = E.inCubic(prog(u, 165, 165.8)); dot(ctx, 0, 0, Z.R * s * 1.02, C.verm); ctx.globalAlpha = 1; } ctx.restore();
  const k = prog(u, 162, 162.1); const t = 'Hepsi tek bir noktaydı.'; 
}

// ================================================================ 166-180  son nokta
function sceneEnd(ctx, u) {
  fill(ctx, C.ink); const q = S.e, sz = q.size, h = q.hero, z = Math.exp(Math.log((0.60 * MIN) / h.r) * prog(u, 176.4, 180.0) ** 4), hops = S.hops;
  ctx.save(); { const m = Math.log(z) / Math.log((0.60 * MIN) / h.r), cx = lerp(h.x, W / 2, clamp(m * 1.6)), cy = lerp(h.y, H / 2, clamp(m * 1.6)); ctx.translate(cx, cy); ctx.scale(z, z); ctx.translate(-h.x, -h.y); }
  for (const g of q.gs) { const at = hops.at[g.n], k = springU(u, at, SPRING.bouncy); if (k <= 0) continue; put(ctx, g.g, g.x, g.y + (1 - k) * sz * 0.5, sz, C.paper, { sx: k, sy: k, body: g.g.ch === '?' }); }
  const b = hops.ball(u), beat = u > 173 && u < 176.4 ? 0.16 * Math.exp(-((u % 1)) * 5) : 0; dot(ctx, b.x, b.y, b.r * (1 + beat), C.verm, 1 + b.sq, 1 - b.sq); ctx.restore();
}
function bakeHops() { // nokta her sözcüğün üstünde seker; son sözcükten sonra soru işaretinin altına oturur
  const q = S.e, words = []; let w = null; for (const g of q.gs) { const nl = !w || g.i !== w.i || g.g.ch === ' '; if (g.g.ch === ' ') { w = null; continue; } if (!w || g.i !== w.i) { w = { i: g.i, x0: g.x, x1: 0, y: g.y, gs: [] }; words.push(w); } w.x1 = g.x + g.g.adv * q.size; w.gs.push(g.n); }
  const us = [168, 169, 170, 171], at = {}; const top = 0.86 * q.size + 40; words.forEach((o, i) => o.gs.forEach((n, j) => (at[n] = us[i] + j * 0.045)));
  const pts = [{ u: 166, x: W / 2, y: H / 2, r: 60 }, ...words.map((o, i) => ({ u: us[i], x: (o.x0 + o.x1) / 2, y: o.y - top, r: q.hero.r })), { u: 172.5, x: q.hero.x, y: q.hero.y, r: q.hero.r }], qm = q.gs[q.gs.length - 1]; at[qm.n] = 172;
  const ball = (u) => { let i = 0; while (i < pts.length - 2 && u >= pts[i + 1].u) i++; const a = pts[i], b = pts[i + 1], t = clamp((u - a.u) / (b.u - a.u)), hh = i === 0 ? 170 : i === pts.length - 2 ? 330 : 150; const land = i > 0 || u >= pts[1].u ? Math.exp(-(u - a.u) * 9) * 0.32 : 0; if (t >= 1) return { x: b.x, y: b.y, r: b.r, sq: 0.35 * M.wobble(u - b.u, 1.8, 4) }; return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) - 4 * hh * t * (1 - t), r: lerp(a.r, b.r, clamp(t * 1.5)), sq: i ? land : 0 }; };
  return { at, ball };
}

// ================================================================ sıra
function draw(ctx, u) {
  if (u < T0) sceneQuestion(ctx, u);
  else if (u < 22.4) { const r = E.outCubic(prog(u, T0, T0 + 1.0)); if (r < 1) { sceneQuestion(ctx, T0 - 0.001); iris(ctx, S.p0.x, S.p0.y, r * reach(S.p0.x, S.p0.y), () => scenePerceptron(ctx, u)); } else scenePerceptron(ctx, u); }
  else if (u < 24) { const b = S.ball(24), k = E.inOutCubic(prog(u, 22.4, 24)), x = lerp(G.cx, b.x, k), y = lerp(G.cy, b.y, k); fill(ctx, C.verm); if (u > 23.6) { sceneDaisy(ctx, u); } const R = lerp(reach(G.cx, G.cy), 30, E.inOutCubic(prog(u, 22.4, 23.9))); iris(ctx, x, y, R, () => { scenePerceptron(ctx, u); ctx.globalAlpha = prog(u, 23.2, 23.7); fill(ctx, C.butter); ctx.globalAlpha = 1; }); }
  else if (u < 36) sceneDaisy(ctx, u);
  else if (u < 43) { sceneXor(ctx, u); halftone(ctx, prog(u, 41.4, 43), C.blue, [0.25, 1]); if (u > 41.8) farSnow(ctx, u, 0); }
  else if (u < 52) sceneWinter(ctx, u);
  else if (u < 58.6) { sceneTerrain(ctx, u); head(ctx, u, 52.6, 58.2, '1986', ['Hatasından', 'öğrendi.'], ['Yanlışını ölç, yokuş aşağı', 'bir adım at. Tekrarla.'], C.paper, { hi: C.paper }); }
  else if (u < 66) sceneBend(ctx, u);
  else if (u < 76) sceneChess(ctx, u);
  else if (u < 90) sceneSee(ctx, u);
  else if (u < 102) { sceneGo(ctx, u); if (u < 90.5) { const r = E.outCubic(prog(u, 90, 90.5)); fill(ctx, C.verm); iris(ctx, ST.x, ST.y, r * reach(ST.x, ST.y), () => sceneGo(ctx, u)); } }
  else if (u < 114) sceneAttn(ctx, u);
  else if (u < 126) sceneScale(ctx, u);
  else if (u < 135.4) sceneProtein(ctx, u);
  else if (u < 145) { sceneImage(ctx, u); if (u < 136) { sceneProtein(ctx, u); } }
  else if (u < 150) sceneDays(ctx, u);
  else if (u < 160) sceneToday(ctx, u);
  else if (u < 166) sceneMosaic(ctx, u);
  else sceneEnd(ctx, u);
}

// Hareket bulanıklığı yalnızca hızlı anlarda
const FAST = [[0, 2.5, 6], [8.2, 11, 5], [22.4, 24, 4], [24, 36, 3], [44, 47, 4], [53, 54, 3], [73.4, 76, 4], [78.4, 81, 4], [88.6, 90.6, 4], [97.6, 98.6, 6], [100.9, 102, 4], [112.8, 114, 4], [114, 124, 3], [143.6, 145, 4], [150, 150.4, 3], [164.6, 172.6, 4], [176.4, 180, 4]];
M.film({
  hits: [], samples: (t) => { const u = M.U(t); const f = FAST.find(([a, b]) => u >= a && u < b); return f ? f[2] : 1; },
  async init() {
    await X.load(); S.prot = alignProtein(D.protXYZ); S.q = layQ(Q.lines, pick(470, 700)); S.p0 = { x: G.cx, y: G.cy }; S.daisy = layDaisy(); S.ball = makeBall();
    S.trials = Array.from({ length: 50 }, (_, k) => 13 + 8.8 * Math.pow(k / 50, 0.52)); S.snow = bakeSnow(); S.chess = bakeChess(); S.dig = bakeDigits(); S.at = layAttn();
    S.e = layQ(Q.end, pick(500, 760)); S.hops = bakeHops(); S.mos = bakeMosaic(); bakeKod();
  },
  draw,
});
