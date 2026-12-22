"""Ters difüzyon: 7 görüntülük veri kümesinin tam skoruyla (kapalı biçim) gürültüden görüntüye ODE."""
import numpy as np
from pathlib import Path
from PIL import Image
D = Path(__file__).parent.parent / "data"
for fmt, (w, h) in {"16x9": (120, 68), "9x16": (68, 120)}.items():
    im = [Image.open(D / f"cat_{fmt}.png")] + [Image.open(D / f"var{i}_{fmt}.png") for i in range(6)]
    X = np.stack([np.asarray(i.convert("RGB").resize((w, h), Image.LANCZOS), float).ravel() / 127.5 - 1 for i in im])
    best = None
    for seed in range(200):   # hangi gürültü kediye akıyor? tohum ara, sonuca karışma
        r = np.random.default_rng(seed); x = r.normal(size=X.shape[1]); T = 48; ts = np.linspace(1, 0, T); F = [x.copy()]
        sig = lambda t: np.sin(t * np.pi / 2) * .9999 + 1e-4; al = lambda t: np.sqrt(1 - sig(t) ** 2)
        first = None
        for a, b in zip(ts[:-1], ts[1:]):
            s, k = sig(a), max(al(a), 1e-3); lg = -((x - k * X) ** 2).sum(1) / (2 * s * s) / 90   # 90: karar daha geç versin
            p = np.exp(lg - lg.max()); p /= p.sum(); x0 = p @ X; eps = (x - k * x0) / s; x = al(b) * x0 + sig(b) * eps; F.append(x.copy())
            if first is None and p.max() > .9: first = (a, p.argmax())
        if p.argmax() == 0: print(fmt, "tohum", seed, "karar anı", first); break
    F = np.clip((np.array(F) + 1) * 127.5, 0, 255).astype(np.uint8); (D / f"diff_{fmt}.bin").write_bytes(F.tobytes()); print(F.shape)
