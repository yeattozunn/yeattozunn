"""NOKTA'da görünen her öğrenme burada gerçekten olur; film.js yalnızca kaydı oynatır.
kullanım: python bake.py [perceptron xor loss mnist boards attn protein]   (MNIST=<klasör>)"""
import sys, json, re, gzip, os
from pathlib import Path
import numpy as np
HERE = Path(__file__).parent; OUT = HERE.parent / "data"; OUT.mkdir(exist_ok=True)
def dump(n, o): (OUT / f"{n}.json").write_text(json.dumps(o, separators=(",", ":"))); print(n, (OUT / f"{n}.json").stat().st_size)
def raw(n, a): (OUT / f"{n}.bin").write_bytes(a.tobytes()); print(n, a.shape, a.dtype, a.nbytes)

def perceptron():
    # 20x20 fotosel, solda/sağda kare lekeli kartlar, %6 gürültü, hata düzeltme kuralı
    r = np.random.default_rng(1958); w = r.normal(0, .55, 400); b = 0.; X = []; W = [w.copy()]; ok = []; Y = []
    for k in range(50):
        y = 1 if r.random() < .5 else -1; s = r.integers(6, 9)
        cx = r.integers(0, 10 - s + 1) + (10 if y > 0 else 0); cy = r.integers(0, 20 - s + 1)
        x = np.zeros((20, 20)); x[cy:cy+s, cx:cx+s] = 1
        x = np.where(r.random((20, 20)) < .04, 1 - x, x).ravel()
        out = 1 if w @ x + b > 0 else -1; ok.append(int(out == y)); Y.append(y)
        # Rosenblatt'ın pekiştirmesi: her denemede küçük, hatada büyük düzeltme
        w = w * .985 + (.30 if out != y else .11) * y * (x - x.mean()); X.append(x); W.append(w.copy())
    W = np.array(W); W /= np.abs(W).max()
    print("ilk 10:", sum(ok[:10]), "son 20:", sum(ok[-20:]))
    dump("perceptron", dict(x=["".join(str(int(v)) for v in x) for x in X], y=Y, ok=ok, w=np.round(W, 2).tolist()))

def xor():
    import jax, jax.numpy as jnp
    def net(p, x):
        for i, (W, b) in enumerate(p):
            x = x @ W + b
            if i < len(p) - 1: x = jnp.tanh(x)
        return x[..., 0]
    def train(X, Y, sizes, steps, lr, snaps, seed, ext):
        k = jax.random.PRNGKey(seed); p = []
        for a, b in zip(sizes[:-1], sizes[1:]):
            k, s = jax.random.split(k); p.append((jax.random.normal(s, (a, b)) * np.sqrt(1 / a), jnp.zeros(b)))
        loss = lambda p: jnp.mean(jnp.logaddexp(0, -Y * net(p, X)))
        m = jax.tree.map(jnp.zeros_like, p); v = m
        @jax.jit
        def step(p, m, v, t):
            l, g = jax.value_and_grad(loss)(p)
            m = jax.tree.map(lambda m, g: .9*m + .1*g, m, g); v = jax.tree.map(lambda v, g: .999*v + .001*g*g, v, g)
            p = jax.tree.map(lambda p, m, v: p - lr*(m/(1-.9**t))/(jnp.sqrt(v/(1-.999**t))+1e-8), p, m, v); return p, m, v, l
        g = np.linspace(-ext, ext, 96); G = np.stack(np.meshgrid(g, g), -1).reshape(-1, 2)
        F = []; L = []
        for t in range(steps + 1):
            if t in snaps: F.append(np.asarray(jax.nn.sigmoid(net(p, G)))); 
            p, m, v, l = step(p, m, v, t + 1); L.append(float(l))
        acc = float(jnp.mean((net(p, X) > 0) == (Y > 0))); print("son kayıp", L[-1], "doğruluk", acc)
        return (np.array(F) * 255).astype(np.uint8), L
    r = np.random.default_rng(1969)
    c = np.array([[-1, -1], [1, 1], [-1, 1], [1, -1]]); X = np.concatenate([q * .8 + r.normal(0, .17, (14, 2)) for q in c]); Y = np.repeat([1, 1, -1, -1], 14)
    sn = sorted(set((np.linspace(0, 1, 40) ** 1.6 * 700).astype(int)))
    F, L = train(X, Y, [2, 6, 6, 1], 700, .012, sn, 5, 2.4); raw("xor", F)
    # tek çizgi: her açıda en iyi eşiğin hata oranı (perceptron neden yetmedi)
    th = np.linspace(0, np.pi, 90); err = []
    for a in th:
        z = X @ [np.cos(a), np.sin(a)]; e = [min(np.mean((z > c) != (Y > 0)), np.mean((z > c) == (Y > 0))) for c in np.linspace(-1.5, 1.5, 61)]; err.append(min(e))
    print("en iyi tek çizgi hatası", min(err))
    n = 90; t = np.linspace(.25, 1, n); a = t * 3.3 * np.pi
    S = np.concatenate([np.stack([t*np.cos(a), t*np.sin(a)], 1), -np.stack([t*np.cos(a), t*np.sin(a)], 1)]) * 1.45; SY = np.repeat([1, -1], n)
    sn2 = sorted(set((np.linspace(0, 1, 56) ** 1.5 * 2600).astype(int)))
    F2, L2 = train(S, SY, [2, 32, 32, 32, 1], 2600, .004, sn2, 3, 2.4); raw("spiral", F2)
    dump("xor_meta", dict(n=[len(F), len(F2)], res=96, ext=2.4, x=np.round(X, 3).tolist(), y=Y.tolist(), s=np.round(S, 3).tolist(), sy=SY.tolist(), best=float(min(err))))

def loss():
    # iki ağırlıklı en küçük ağ: y = sin(w x + b). Hatasının haritası dağlık bir arazidir.
    x = np.linspace(-1.6, 1.6, 40); tgt = np.sin(2.2 * x + .4)
    f = lambda w, b: np.mean((np.sin(w * x + b) - tgt) ** 2)
    def grad(w, b): e = np.sin(w*x+b) - tgt; c = np.cos(w*x+b); return np.array([np.mean(2*e*c*x), np.mean(2*e*c)])
    N = 120; ws = np.linspace(-1.5, 7.5, N); bs = np.linspace(-3.4, 4.2, N); Z = np.array([[f(w, b) for w in ws] for b in bs])
    best = None
    for w0 in np.linspace(4.0, 7, 13):
        for b0 in np.linspace(-3, 3.6, 23):
            p = np.array([w0, b0]); v = np.zeros(2); T = [p.copy()]
            for _ in range(400): v = .94 * v - .012 * grad(*p); p = p + v; T.append(p.copy())
            T = np.array(T); in_ = (T[:, 0].min() > -1.3) and (T[:, 0].max() < 7.3) and (T[:, 1].min() > -3.2) and (T[:, 1].max() < 4)
            if f(*p) < .002 and in_:
                Ln = np.abs(np.diff(T, axis=0)).sum()
                if best is None or Ln > best[0]: best = (Ln, T)
    T = best[1]; print("başlangıç", T[0], f(*T[0]), "bitiş", T[-1], f(*T[-1]), "yol", best[0])
    dump("loss", dict(n=N, w=[ws[0], ws[-1]], b=[bs[0], bs[-1]], z=np.round(Z.ravel(), 3).tolist(), path=np.round(T, 3).tolist(), l=[round(float(f(*q)), 4) for q in T]))

def mnist():
    import jax, jax.numpy as jnp
    D = Path(os.environ["MNIST"]); X = np.frombuffer(gzip.open(D/"train-images-idx3-ubyte.gz").read(), np.uint8, offset=16).reshape(-1, 784) / 255.; Y = np.frombuffer(gzip.open(D/"train-labels-idx1-ubyte.gz").read(), np.uint8, offset=8)
    X = X.astype(np.float32); show = np.arange(59000, 60000); tr = np.arange(0, 50000)
    k = jax.random.PRNGKey(12); sz = [784, 256, 128, 3]; p = []
    for a, b in zip(sz[:-1], sz[1:]): k, s = jax.random.split(k); p.append((jax.random.normal(s, (a, b)) * np.sqrt(2 / a), jnp.zeros(b)))
    k, s = jax.random.split(k); C = jax.random.normal(s, (10, 3)); P = (p, C)
    def emb(p, x):
        for i, (W, b) in enumerate(p):
            x = x @ W + b
            if i < 2: x = jax.nn.relu(x)
        return x / (jnp.linalg.norm(x, axis=-1, keepdims=True) + 1e-6)
    def logits(P, x): C = P[1] / jnp.linalg.norm(P[1], axis=1, keepdims=True); return 14 * emb(P[0], x) @ C.T
    def L(P, x, y): return -jnp.mean(jax.nn.log_softmax(logits(P, x))[jnp.arange(len(y)), y])
    @jax.jit
    def step(P, m, v, t, x, y, lr):
        g = jax.grad(L)(P, x, y); m = jax.tree.map(lambda a, b: .9*a+.1*b, m, g); v = jax.tree.map(lambda a, b: .999*a+.001*b*b, v, g)
        return jax.tree.map(lambda p, m, v: p - lr*(m/(1-.9**t))/(jnp.sqrt(v/(1-.999**t))+1e-8), P, m, v), m, v
    m = jax.tree.map(jnp.zeros_like, P); v = m; r = np.random.default_rng(0); T = 4000; sn = set((np.linspace(0, 1, 48) ** 2.2 * T).astype(int)); E = []; acc = []
    for t in range(T + 1):
        if t in sn: E.append(np.asarray(emb(P[0], X[show]))); acc.append(float(jnp.mean(jnp.argmax(logits(P, X[show]), 1) == Y[show])))
        i = r.choice(tr, 128); P, m, v = step(P, m, v, t + 1, X[i], Y[i], 1.5e-3 * (1 - t / T * .9))
    print("görülmemiş rakamlarda doğruluk", acc[0], acc[-1])
    raw("mnist_pos", (np.array(E) * 32000).astype(np.int16)); raw("mnist_img", (X[show] * 255).astype(np.uint8))
    dump("mnist", dict(n=len(show), snaps=len(E), y=Y[show].tolist(), acc=np.round(acc, 3).tolist()))

def boards():
    import chess
    b = chess.Board(); S = "e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 Ngf6 Bd3 e6 N1f3 h6 Nxe6 Qe7 O-O fxe6 Bg6+ Kd8 Bf4 b5 a4 Bb7 Re1 Nd5 Bg3 Kc8 axb5 cxb5 Qd3 Bc6 Bf5 exf5 Rxe7 Bxe7 c4".split()
    fr = [b.board_fen()]; mv = []
    for s in S: m = b.parse_san(s); mv.append([m.from_square, m.to_square]); b.push(m); fr.append(b.board_fen())
    sgf = (HERE / "alphago_g2.sgf").read_text(); g = [[ord(c[0]) - 97, ord(c[1]) - 97, k] for k, c in re.findall(r";([BW])\[(\w\w)\]", sgf)]
    print("37. hamle:", g[36], "toplam", len(g)); dump("boards", dict(fen=fr, mv=mv, san=S, go=g))

def attn():
    # küçük bir dikkat ağı: "<özne> <nesne>da/de uyudu çünkü o <sıfat>" cümlesinde "o" kimi gösteriyor?
    import jax, jax.numpy as jnp
    A = "kedi köpek çocuk bebek kaplan yolcu".split(); T = "halıda koltukta yatakta minderde çimende kumda".split()
    adA = "yorgundu uykuluydu hastaydı açtı".split(); adT = "yumuşaktı sıcaktı rahattı temizdi".split(); V = {w: i for i, w in enumerate(A + T + adA + adT + ["uyudu", "çünkü", "o"])}
    r = np.random.default_rng(2017)
    def batch(n):
        X, Y = [], []
        for _ in range(n):
            an = r.random() < .5; X.append([V[r.choice(A)], V[r.choice(T)], V["uyudu"], V["çünkü"], V["o"], V[r.choice(adA if an else adT)]]); Y.append(0 if an else 1)
        return np.array(X), np.array(Y)
    d = 24; k = jax.random.split(jax.random.PRNGKey(7), 8); I = lambda i, *s: jax.random.normal(k[i], s) * .3
    P = dict(e=I(0, len(V), d), pos=I(1, 6, d), q1=I(2, d, d), k1=I(3, d, d), v1=I(4, d, d), q2=I(5, d, d), k2=I(6, d, d))
    def f(P, x):
        h = P["e"][x] + P["pos"]; a1 = jax.nn.softmax((h @ P["q1"]) @ (h @ P["k1"]).swapaxes(-1, -2) / d ** .5, -1); h2 = h + a1 @ (h @ P["v1"])
        return jax.nn.softmax((h2[:, 4] @ P["q2"])[:, None] @ (h2 @ P["k2"]).swapaxes(-1, -2) / d ** .5, -1)[:, 0]
    L = lambda P, x, y: -jnp.mean(jnp.log(f(P, x)[jnp.arange(len(y)), y] + 1e-9)); gr = jax.jit(jax.value_and_grad(L)); m = jax.tree.map(jnp.zeros_like, P); v = m
    snaps = [P]
    for t in range(1, 401):
        l, g = gr(P, *batch(64)); m = jax.tree.map(lambda a, b: .9*a+.1*b, m, g); v = jax.tree.map(lambda a, b: .999*a+.001*b*b, v, g)
        P = jax.tree.map(lambda p, m, v: p - .004*(m/(1-.9**t))/(jnp.sqrt(v/(1-.999**t))+1e-8), P, m, v)
        if t in (6, 14, 24, 40): snaps.append(P)
    o = {}
    for ad in ("yorgundu", "yumuşaktı"): s = np.array([[V[w] for w in ["kedi", "halıda", "uyudu", "çünkü", "o", ad]]]); o[ad] = [np.round(np.asarray(f(q, s))[0], 3).tolist() for q in snaps + [P]]
    print(o); dump("attn", o)

def protein():
    A = [];
    for l in (HERE / "1gfl.pdb").read_text().splitlines():
        if l.startswith("ATOM") and l[12:16].strip() == "CA" and l[21] == "A" and l[16] in " A": A.append([float(l[30:38]), float(l[38:46]), float(l[46:54])])
    A = np.array(A); n = len(A); b = np.diff(A, axis=0); L = np.linalg.norm(b, axis=1); u = b / L[:, None]
    ang = np.arccos(np.clip((u[:-1] * u[1:]).sum(1), -1, 1)); nrm = np.cross(u[:-1], u[1:]); dih = np.arctan2((np.cross(nrm[:-1], nrm[1:]) * u[1:-1]).sum(1), (nrm[:-1] * nrm[1:]).sum(1))
    def build(an, di):
        X = np.zeros((n, 3)); U = np.array([1., 0, 0]); N = np.array([0, 0, 1.]); X[1] = U * L[0]
        for i in range(1, n - 1):
            if i > 1: c, s = np.cos(di[i-2]), np.sin(di[i-2]); N = N * c + np.cross(U, N) * s
            c, s = np.cos(an[i-1]), np.sin(an[i-1]); U = U * c + np.cross(N, U) * s; U /= np.linalg.norm(U); N -= U * (N @ U); N /= np.linalg.norm(N); X[i+1] = X[i] + U * L[i]
        return X
    def fit(M, R):
        a = M.mean(0); c = R.mean(0); Uu, _, Vt = np.linalg.svd((M - a).T @ (R - c)); D = np.diag([1, 1, np.sign(np.linalg.det(Uu @ Vt))]); return (M - a) @ (Uu @ D @ Vt)
    full = build(ang, dih); full = fit(full, A); print("yeniden kurma hatası (Å):", np.abs(full - (A - A.mean(0))).max())
    F = 72; fr = [None] * F; prev = full
    e0 = np.full_like(ang, .10); d0 = np.where(np.arange(len(dih)) % 2, 2.6, -2.6) * 0 + np.pi
    for k in range(F - 1, -1, -1):
        t = k / (F - 1); ph = np.linspace(0, .45, len(ang)); q = np.clip((t - ph) / .55, 0, 1); q = q * q * (3 - 2 * q)
        dd = (dih - d0 + np.pi) % (2 * np.pi) - np.pi
        X = build(e0 + (ang - e0) * q, d0 + dd * (q[:-1])); prev = fit(X, prev); fr[k] = prev
    fr = np.array(fr).astype(np.float32); print([round(float(np.linalg.norm(f, axis=1).max()), 1) for f in fr[::10]]); raw("protein", fr); dump("protein", dict(n=n, f=F))

for f in (sys.argv[1:] or "perceptron xor loss mnist boards attn protein".split()): print("==", f); globals()[f]()
