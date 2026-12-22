# /// script
# dependencies = ["fonttools", "brotli"]
# ///
"""Bagel Fat One has no İ / Ş: compose them from its own I + period, S + cedilla. -> display-tr.woff2"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.t2CharStringPen import T2CharStringPen
from fontTools import subset
H = Path(__file__).parent
f = TTFont(H / "display.woff2"); gs = f.getGlyphSet(); cm = f.getBestCmap()
def bounds(g):
    p = BoundsPen(gs); gs[g].draw(p); return p.bounds
print(sorted(f.keys()), {c: bounds(cm[ord(c)]) for c in "ISi.¸" if ord(c) in cm})
I, S, dot, ced = (cm[ord(c)] for c in "IS.¸")
def build(target, base, mark, dx, dy):
    w = f["hmtx"][base][0]
    pen = TTGlyphPen(gs) if "glyf" in f else T2CharStringPen(w, gs)
    gs[base].draw(pen); gs[mark].draw(TransformPen(pen, (1, 0, 0, 1, dx, dy)))
    if "glyf" in f: f["glyf"][target] = pen.glyph()
    else:
        cff = f["CFF "].cff.topDictIndex[0]; old = cff.CharStrings[target]
        cff.CharStrings[target] = pen.getCharString(old.private, old.globalSubrs)
    f["hmtx"][target] = (w, f["hmtx"][base][1])
bi, bs, bd, bc = map(bounds, (I, S, dot, ced))
c = lambda b: (b[0] + b[2]) / 2
# reuse two glyph slots the film never needs
ti, ts = cm[ord("¤")], cm[ord("¦")]
build(ti, I, dot, c(bi) - c(bd), bi[3] + 30 - bd[1])
build(ts, S, ced, c(bs) - c(bc), 0)
for t in f["cmap"].tables:
    if t.isUnicode():
        t.cmap.pop(ord("¤"), None); t.cmap.pop(ord("¦"), None); t.cmap[0x130] = ti; t.cmap[0x15E] = ts
o = subset.Options(); o.layout_features = []
s = subset.Subsetter(o); s.populate(unicodes=[0x130, 0x15E]); s.subset(f)
f.flavor = "woff2"; f.save(H / "display-tr.woff2")
