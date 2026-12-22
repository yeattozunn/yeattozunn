"""NOKTA'nın müziği ve sesleri: hepsi burada sentezlenir. 120 bpm, 180 vuruş.
Tema: Daisy Bell (1892), bir bilgisayarın söylediği ilk şarkı. Re-Si-Sol-Re inişi film boyunca döner;
her bölüm kendi çağının sesiyle çalar (röle, vokal kanalı, FM, breakbeat, sidechain...)."""
import json, sys
from pathlib import Path
import numpy as np
HERE = Path(__file__).parent; sys.path.insert(0, str(HERE))
from dsp import *
import scipy.io.wavfile as wf
DUR, BPM = 90.0, 120; M_, S_, V_ = Bus(DUR, BPM), Bus(DUR, BPM), Bus(DUR, BPM)   # müzik, efekt, büyük yankı
def m(sig, u, g=1., p=0.): M_.add(sig, u, g, p)
def s(sig, u, g=1., p=0.): S_.add(sig, u, g, p)
def v(sig, u, g=1., p=0.): V_.add(sig, u, g, p)
def T(b): return int(b * .5 * SR)
def fm(note, L, idx=2.5, ratio=2., dec=.5, idec=.15, a=.002):
    n = int(L * SR); t = tvec(n); f = hz(note); return np.sin(2*np.pi*f*t + idx*np.exp(-t/idec)*np.sin(2*np.pi*f*ratio*t)) * np.exp(-t/dec) * (1-np.exp(-t/a)) * np.clip((L-t)/.02, 0, 1)
def sine(note, L, dec=.3, a=.003): return fm(note, L, 0, 1, dec, a=a)
def sq(note, L, dec=.12, duty=.5, cut=3500): n = int(L*SR); t = tvec(n); ph = (hz(note)*t) % 1; return filt(np.where(ph < duty, 1., -1.) - (2*duty-1), "lowpass", cut) * np.exp(-t/dec) * (1-np.exp(-t/.001)) * np.clip((L-t)/.01, 0, 1)
def bell(note, L=2.5, dec=.9): return fm(note, L, 3.2, 3.5, dec, .25) + .4*fm(note, L, 1., 1., dec*1.3, .4)
def tick(f=2600, d=.004, L=.05): n = int(L*SR); t = tvec(n); return filt(rng.standard_normal(n), "bandpass", [f*.7, min(f*1.5, 20000)]) * np.exp(-t/d) * 2.2
def relay(f=900): n = int(.06*SR); t = tvec(n); return (np.sin(2*np.pi*f*t)*np.exp(-t/.006) + filt(rng.standard_normal(n), "highpass", 2500)*np.exp(-t/.003)*.8 + np.roll(filt(rng.standard_normal(n), "highpass", 3500)*np.exp(-t/.002)*.5, int(.012*SR)))
def pop(note="D6", L=.12): n = int(L*SR); t = tvec(n); f = hz(note)*(1+.7*np.exp(-t/.012)); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.035)*(1-np.exp(-t/.001))
def wood(f=950, L=.18): n = int(L*SR); t = tvec(n); return sum(a*np.sin(2*np.pi*f*r_*t)*np.exp(-t/d) for r_, a, d in [(1, 1, .022), (2.41, .6, .012), (3.9, .35, .008), (.38, .7, .035)]) + filt(rng.standard_normal(n), "bandpass", [2000, 9000])*np.exp(-t/.0025)*1.1
def boom(L=2.4, f0=95, f1=30, d=.75): n = int(L*SR); t = tvec(n); f = f1+(f0-f1)*np.exp(-t/.09); x = np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/d); return np.tanh(2.2*x) + filt(rng.standard_normal(n), "lowpass", 900)*np.exp(-t/.07)*.7
def snare(gate=True): n = int(.34*SR); t = tvec(n); e = np.where(t < .20, np.exp(-t/.25), np.exp(-(t-.20)/.012)*np.exp(-.20/.25)) if gate else np.exp(-t/.08); return filt(rng.standard_normal(n), "bandpass", [350, 7500])*e*.8 + np.sin(2*np.pi*(190+60*np.exp(-t/.02))*t)*np.exp(-t/.07)
def rev(x): return x[..., ::-1]
def noisebed(L, f0, f1, q=.8): n = int(L*SR); return sweep_filter(rng.standard_normal(n), np.geomspace(f0, f1, n), "bandpass", q)
def fade(x, a, b): n = x.shape[-1]; t = tvec(n); L = n/SR; return x*np.clip(t/max(a, 1e-4), 0, 1)*np.clip((L-t)/max(b, 1e-4), 0, 1)
def suck(L): return filt(fade(rev(crash(L)), .3, .004), 'lowpass', 9000)
def shelf(x, f, db): return np.stack([c + (10**(db/20)-1)*filt(c, 'highpass', f, 1) for c in x])
def blip_drop(n0, n1, L): n = int(L*SR); f = np.geomspace(hz(n0), hz(n1), n); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.linspace(1, .2, n)
DAISY = [(0, "D5", 1.5), (1.5, "B4", 1.5), (3, "G4", 1.5), (4.5, "D4", 1.5), (6, "E4", .5), (6.5, "F#4", .5), (7, "G4", .5), (7.5, "E4", 1), (8.5, "G4", .5), (9, "D4", 3)]
CH = {"Em": ["E3", "G3", "B3", "D4"], "C": ["C3", "E3", "G3", "D4"], "G": ["G2", "D3", "B3", "D4"], "D": ["D3", "F#3", "A3", "E4"], "Am": ["A2", "E3", "G3", "C4"]}
BASS = {"Em": "E2", "C": "C2", "G": "G1", "D": "D2", "Am": "A1"}

# --------------------------------------------------------- 0-10 soru
v(boom(3.2, 80, 32, 1.1), 0, .85); m(fade(pad_chord(["G2", "D3"], 5.0, (180, 700), attack=.02, release=.4), .01, .5), 0, .5)
v(sine("D5", 2.5, .7), 0, .5)
for u, n in [(1, "G3"), (2, "B3"), (3, "D4")]: s(pop(n, .3), u, .5); m(bass_note({"G3": "G1", "B3": "G1", "D4": "D2"}[n], .3), u, .5)
v(bell("D6", 2, .5), 3.45, .22)
for u, n in zip([5, 5.5, 6, 6.5, 7, 7.5], ["D5", "B4", "G4", "D5", "B4", "D4"]): v(sine(n, .8, .18), u, .42, (u*2 % 2 - .5)*.8); s(tick(5200), u, .25)
s(suck(1.0), 8, .26); s(blip_drop("D6", "D3", 1.0), 8, .25); r_ = np.random.default_rng(3)
for k in range(26): s(wood(500+900*r_.random()), 8.5+k*.052+r_.random()*.04, .16*(.4+.6*r_.random()), r_.random()*1.4-.7)
# --------------------------------------------------------- 10-24 perceptron: denemeler sesin kendisi
v(boom(1.8, 110, 42, .4), 10, .9); s(crash(1.2), 10, .28)
for k in range(12): s(pop(["G4", "B4", "D5", "G5"][k % 4], .08), 10.15+k*.09, .16, (k % 3-1)*.6)
P_ = json.loads((HERE.parent/"data/perceptron.json").read_text()); tr = [13+8.8*(k/50)**.52 for k in range(51)]
for k in range(50):
    g = tr[k+1]-tr[k]; y = P_["y"][k] if P_["ok"][k] else -P_["y"][k]; s(relay(700 if y < 0 else 1050), tr[k], .30, .55*y); s(sq("G4" if y < 0 else "D5", .11, .04, .5), tr[k]+g*.18, .17, .5*y)
    if not P_["ok"][k]: s(sq("C#3", .22, .1, .5, 1200), tr[k]+g*.4, .30)
for b in range(10, 22):
    m(bass_note(["G2", "D2"][b % 2], .22, 500), b, .55); m(relay(500), b+.5, .3, -.3)
    if b >= 12: m(kick(True), b, .42)
    if b >= 14: m(hat(), b+.5, .10); m(pluck(["B3", "D4"] if (b//2) % 2 else ["G3", "B3"], .18, 1800), b+.5, .28, .3)
    if b >= 18: m(hat(), b+.25, .06, .4); m(hat(), b+.75, .06, -.4)
s(suck(.8), 22.4, .26); s(blip_drop("G5", "D4", .75), 22.4, .22)
# --------------------------------------------------------- 24-36 Daisy Bell: formant sentezi (Kelly-Lochbaum'un torunu)
def sing(note, L, keys, cons=None, end=None):
    """keys: [(oran, F1, F2, F3)], cons: (tür, süre)"""
    n = int(L*SR); t = tvec(n); f = hz(note)*(1+.007*np.sin(2*np.pi*5.4*t)*np.clip((t-.2)/.2, 0, 1)); src = saw(f, n)*.8 + rng.standard_normal(n)*.02; p = t/L; out = np.zeros(n); K = np.array(keys)
    for j, (g, q) in enumerate([(1., 6), (.75, 11), (.42, 14)]): out += g*sweep_filter(src, np.interp(p, K[:, 0], K[:, j+1]), "bandpass", q)
    out += .16*sweep_filter(src, np.full(n, 3600.), "bandpass", 12); e = np.clip(t/.03, 0, 1)*np.clip((L-t)/.06, 0, 1)
    if cons:
        k, d = cons; c = t < d
        if k in "dg": out *= np.clip((t-d*.6)/.02, 0, 1); out += filt(rng.standard_normal(n), "bandpass", [2500, 6000] if k == "d" else [1200, 3000])*np.exp(-np.abs(t-d*.6)/.006)*.5
        if k == "z": out = out*np.where(c, .35, 1) + filt(rng.standard_normal(n), "highpass", 4500)*np.where(c, 1, np.exp(-(t-d)/.012))*.16*np.clip(t/.03, 0, 1)
        if k == "s": out = out*np.clip((t-d)/.02, 0, 1) + filt(rng.standard_normal(n), "highpass", 5000)*np.where(c, 1, np.exp(-(t-d)/.01))*.22*np.clip(t/.03, 0, 1)
        if k == "m": out *= np.where(c, .4, 1)
    if end == "n": out *= np.clip((L-t)/.12, .35, 1)
    return np.round(out*e/np.abs(out).max()*40)/40   # biraz kaba nicemleme: 1961
EY = [(0, 560, 1750, 2500), (.45, 480, 2000, 2600), (1, 330, 2250, 2850)]; IY = [(0, 300, 2000, 2700), (.2, 280, 2280, 2950), (1, 280, 2280, 2950)]
SY = [(EY, ("d", .05), None), (IY, ("z", .09), None), (EY, ("d", .05), None), (IY, ("z", .09), None), ([(0, 350, 1900, 2500), (.4, 420, 1950, 2550), (1, 330, 1500, 2300)], ("g", .04), None), (IY, ("m", .06), None), ([(0, 290, 2200, 2900), (.4, 480, 950, 2400), (1, 470, 1250, 1750)], None, None), ([(0, 680, 1700, 2450), (.7, 600, 1650, 2450), (1, 320, 1500, 2400)], None, "n"), ([(0, 480, 1300, 2100), (1, 460, 1300, 1650)], ("s", .09), None), ([(0, 320, 1500, 2300), (.15, 310, 950, 2250), (1, 300, 850, 2200)], ("d", .05), None)]
for (b, n, L), (k, c, e) in zip(DAISY, SY): x = sing(n, L*.5*.97 if b < 9 else 1.35, k, c, e); s(x, 24+b, .62); v(x, 24+b, .10); s(pop({"D5": "D6", "B4": "B5", "G4": "G5", "D4": "D5", "E4": "E5", "F#4": "F#5"}[n], .09), 24+b, .20)
for i, c in enumerate(["G", "G", "C", "G", "Am", "Am", "D", "D"]):
    u = 24+i*1.5; m(sq(BASS[c].replace("1", "2"), .3, .16, .5, 900), u, .30); 
    for o in (.5, 1.): m(harmonium(CH[c][1:], .17, 1900), u+o, .22)
s(fade(riser(1.0), .1, .01), 34, .30); s(blip_drop("D4", "D6", .55), 34.9, .16)
# --------------------------------------------------------- 36-52 tek çizgi, kış
v(boom(1.4, 100, 45, .3), 36, .7)
for c in range(4):
    for q in range(7): s(pop(["E5", "B4", "E5", "B4"][c], .07), 35.75+c*.5+q*.045, .15, (-1)**c*.5)
for b in np.arange(36, 41.5, .5): m(bass_note("E2", .16, 420), b, .42)
s(whoosh(.3, 800, 3000), 37.4, .3)
for i, b in enumerate([38, 39, 40, 41]): s(whoosh(.28, 2400, 700), b-.12, .34); s(sq("Bb2", .34, .2, .5, 900), b+.12, .38); s(sq("E3", .34, .2, .5, 900), b+.12, .28); m(kick(), b, .5)
s(tick(1400, .012, .1), 41.7, .9); s(blip_drop("E4", "E2", .7), 41.75, .3)
w = noisebed(5.6, 300, 700, 1.4); t = tvec(len(w)); w *= (.55+.45*np.sin(2*np.pi*.23*t+1))*np.clip(t/1., 0, 1)*np.clip((5.6-t)/1.2, 0, 1); m(np.stack([w, np.roll(w, 900)]), 41.6, .62)
m(fade(pad_chord(["E2", "B2", "G3"], 5.2, (240, 420), attack=.8, release=1.), .8, 1.), 42.4, .62)
for u in (44, 45, 46): v(boom(2.0, 70, 33, .55), u, .72); s(filt(rng.standard_normal(int(.25*SR)), "lowpass", 700)*np.exp(-tvec(int(.25*SR))/.06), u, .6)
for u, n in [(43.2, "D6"), (46.75, "B5"), (48.25, "G5"), (49.75, "E5"), (51, "D5")]: v(bell(n, 3, .8), u, .20, (u % 2-1)*.5)
# --------------------------------------------------------- 52-66 1986: FM, kapılı trampet, arpej
v(fade(riser(1.0), .2, .01), 52, .28); s(pop("D5", .3), 54, .5); v(boom(1.6, 100, 40, .4), 54, .7)
PR = ["Em", "C", "G", "D"]
for b in range(54, 66):
    c = PR[((b-54)//3) % 4] if b < 66 else "Em"; op = np.clip((b-54)/9, 0, 1)
    if b < 65: m(kick(), b, .62); m(hat(True), b+.5, .13)
    if b % 2 == 1 and b < 65: m(snare(), b, .40); v(snare(), b, .10)
    for q in range(4):
        if b+q*.25 < 65: m(bass_note(BASS[c], .13, 300+900*op), b+q*.25, .42 if q else .2)
        m(fm(CH[c][[0, 2, 1, 3][q]][:-1]+str(int(CH[c][[0, 2, 1, 3][q]][-1])+1), .22, 2.+2*op, 1., .11, .06), b+q*.25, .20+.08*op, (-1)**q*.5)
for i in range(4): m(pad_chord(CH[PR[i]], 1.55, (700+500*i, 1200+700*i), attack=.03, release=.12), 54+i*3, .34)
for u, n in [(56, "D5"), (57, "B4"), (58, "G4"), (59, "D5"), (60, "B5"), (61, "G5"), (62.5, "D6"), (63.5, "B5"), (64.5, "G5")]: v(fm(n, .8, 3.5, 1., .35, .2), u, .22, .2)
s(whoosh(.7, 500, 2500), 59.2, .35); s(pop("B5", .2), 62.5, .5); v(crash(1.), 62.5, .15)
for k in range(8): s(wood(700+60*k), 65.05+k*.11, .24, (k % 2-.5))
# --------------------------------------------------------- 66-76 satranç saati
B_ = json.loads((HERE.parent/"data/boards.json").read_text()); ply = [67.3+5.2*(k/35)**.86 for k in range(36)]+[73.5]
v(boom(1.2, 90, 40, .3), 66, .6); m(fade(pad_chord(["E2", "B2", "E3", "G3"], 3.9, (260, 1400), attack=.1, release=.1), .1, .05), 66, .42)
for b in np.arange(66, 73, .5): s(tick(3600 if b % 1 else 2500, .005), b, .5, .3 if b % 1 else -.3)
for k, u in enumerate(ply[:36]): s(wood([720, 900][k % 2]), u+.12, .38, [-.25, .25][k % 2])
for b in range(67, 73):
    for o, g in [(0, .55), (.625, .32), (1.25, .0)]: 
        if g: m(kick(), b+o, g)
    if b % 2 == 0: m(snare(False), b, .36); m(snare(False), b+.75, .12)
    for q in range(4): m(hat(), b+q*.25, .10+.06*(q == 2), .3)
    m(bass_note(["E1", "E1", "G1", "A1", "B1", "B1"][b-67], .4, 380), b, .55)
s(fade(riser(.75), .05, .004), 72, .4); v(boom(2.6, 120, 34, .7), 73.62, 1.); s(wood(480, .3), 73.62, .9); v(pad_chord(["E3", "G3", "Bb3", "E4"], .8, (2600, 400), attack=.004, release=.4), 73.62, .5)
for q, g in [(74.75, .5), (75.0, .32), (75.13, .2)]: s(wood(420, .25), q, g)
s(whoosh(.62, 300, 2600, .95), 74.75, .5)
# --------------------------------------------------------- 76-90 2012: büyük düşüş
v(boom(2.8, 110, 32, .8), 76, 1.); s(crash(1.5), 76, .3); 
for k in range(30): s(pop(["D5", "E5", "G5", "B5"][k % 4], .05), 75.9+k*.045, .10, (k % 5-2)/2.5)
m(fade(pad_chord(["G2", "D3", "G3", "A3"], 2.4, (300, 700), attack=.02, release=.4), .01, .3), 76, .5); s(whoosh(1.3, 3000, 250, .4), 78.4, .5); v(rev(boom(1.2, 70, 40, .5)), 78.6, .3)
kk = []; PR2 = ["Em", "C", "G", "D"]
for b in range(81, 89):
    c = PR2[((b-81)//2) % 4]; L_ = np.clip((b-80)/6, 0, 1); m(kick(), b, .78); kk.append(b*.5); m(hat(True), b+.5, .18); m(bass_note(BASS[c], .2, 500), b+.5, .62); m(bass_note(BASS[c], .1, 900), b+.75, .4)
    if b % 2 == 0: m(clap(), b, .36)
    if b % 2 == 1: P0 = pad_chord(CH[c]+[CH[c][1][:-1]+"4"], 1., (900+2600*L_, 1600+4200*L_), attack=.01, release=.05); m(P0*sidechain([0, .5], P0.shape[1], .75, .13), b, .62)
    for q in range(4): m(pluck([["D5", "B4", "G4", "D4"][q]], .2, 2000+3000*L_), b+q*.25, .22*L_+.05, (-1)**q*.6)
r_ = np.random.default_rng(9)
for k in range(130): f = r_.random()**.7; s(pop(["D6", "B5", "G6", "D7", "E6"][k % 5], .05), 81+5.5*f, .05+.03*f, r_.random()*2-1)
for y in range(10): s(pop(["G4", "A4", "B4", "D5", "E5", "G5", "A5", "B5", "D6", "E6"][y], .14), 85.6+y*.1, .22, y/5-1)
s(suck(1.0), 88, .30); s(blip_drop("D6", "D2", .6), 88.7, .3)
# --------------------------------------------------------- 90-102 Go: taşlar, sessizlik, 37
s(wood(820, .3), 90, .6); d = harmonium(["G2", "D3"], 3.6, 500); m(fade(d, .6, 1.), 90, .22)
for k in range(36): u = 90.4+5*(k/35)**.9; s(wood(1050 if k % 2 else 820), u, .5, .5*np.sin(k*2.3)); v(wood(1050 if k % 2 else 820), u, .10)
for u, g in [(96, .22), (97, .28)]: m(filt(boom(.6, 60, 40, .12), "lowpass", 120), u, g*1.6)
v(sine("D6", 1.6, 1.2, .5), 95.6, .05)
s(wood(620, .4), 98, 1.4); v(boom(4., 130, 28, 1.2), 98, 1.25); v(wood(620, .4), 98, .9); s(crash(2.), 98, .22)
v(fade(pad_chord(["G2", "D3", "B3", "F#4", "A4"], 1.9, (2600, 900), attack=.005, release=.5), .004, .5), 98, .42)
for u, n in [(98.5, "D5"), (99.25, "B4"), (100, "G4"), (100.75, "D4")]: v(bell(n, 2., .7), u, .26)
s(whoosh(.55, 400, 2400), 100.9, .3)
# --------------------------------------------------------- 102-114 dikkat: lo-fi
for i, c in enumerate(["G", "Em", "C", "D", "G", "Em"]): u = 102+2*i; m(keys(CH[c]+["A4" if c in "GD" else "B4"], .95), u, .40); m(keys(CH[c][1:], .4), u+1.25, .20); m(bass_note(BASS[c], .45, 300), u, .50); m(bass_note(BASS[c], .2, 300), u+1.5, .34)
for b in range(103, 113):
    if b % 2 == 0: m(kick(True), b, .55); m(kick(True), b+.75, .28)
    else: m(clap(True), b, .22)
    for q in (0, .5): m(hat(), b+q+(.04 if q else 0), .09, .2)
for i in range(6): s(pop(["G4", "A4", "B4", "D5", "E5", "G5"][i], .1), 102+i*.12, .22, i/3-1)
for u, n in [(103.5, "D4"), (104.5, "G4"), (105.25, "B4"), (106, "A4"), (106.75, "B4"), (107.5, "D5")]: v(fm(n, .9, 1.6, 2., .35), u, .28)
s(whoosh(.25, 900, 3500), 109, .35); s(blip_drop("D5", "B4", .3), 109.8, .25); v(fm("B4", 1., 1.8, 2., .4), 110, .34); s(whoosh(.6, 2500, 300), 112.8, .32)
# --------------------------------------------------------- 114-126 büyüme: her adım bir kat daha büyük
v(sine("G3", 1.2, .5), 114, .55); st = [(116, .5), (118.6, .7), (121.2, .9), (124, 1.2)]; pv = 114.4
for i, (u, g) in enumerate(st):
    a = u-(1.7 if i == 0 else 1.9); L = (u-a)*.5; s(fade(riser(L), .05, .004), a, .22+.12*i); n = int(L*SR); x = saw(np.geomspace(110*(1+i*.5), 440*(1+i*.5), n), n); s(fade(sweep_filter(x, np.geomspace(300, 5000, n), "lowpass", 1.2), .1, .003), a, .07+.03*i)
    v(boom(1.6+.6*i, 110, 40-3*i, .35+.2*i), u, g); s(crash(.8+.4*i), u, .10+.06*i); nt = [["G3", "D4"], ["C3", "G3", "E4"], ["D3", "A3", "F#4", "D5"], ["G2", "D3", "G3", "B3", "D4", "G4", "D5"]][i]
    L2 = .85 if i < 3 else .45; m(fade(pad_chord(nt, L2, (1800+1500*i, 900+900*i), attack=.004, release=.08), .003, .08), u, .42+.10*i)
    for q in np.arange(a, u-.05, [.5, .25, .25, .125][i]): m(kick(True) if i < 2 else kick(), q, .25+.35*(q-a)/(u-a))
s(pop("D7", .1), 124.95, .5); v(pop("D7", .1), 124.95, .2); s(whoosh(.4, 2600, 500), 125.3, .35)
# --------------------------------------------------------- 126-136 protein: katlandıkça sıklaşan yaylar
v(sine("D4", 3, 1.2, .1), 125.6, .30); r_ = np.random.default_rng(20)
A = ["D4", "B3", "G3", "D3", "E4", "C4", "G3", "E3", "D5", "B4", "G4", "D4", "F#5", "D5", "A4", "F#4"]; u = 126.; k = 0
while u < 134.8: n = A[k % 16]; m(ks_pluck(hz(n), .7, .45, 0.), u, .20+.10*min(1, (u-126)/5), .7*np.sin(k)); v(fm(n[:-1]+str(int(n[-1])+1), .5, 1.2, 2., .2), u, .07); k += 1; u += .5 if u < 128 else .25
for i, c in enumerate(["G", "C", "G", "D"]): m(fade(pad_chord(CH[c]+["B4" if c in "GC" else "A4"], 1.35, (500+400*i, 900+600*i), attack=.25, release=.3), .2, .25), 127+2*i, .40)
v(bell("D6", 3, .9), 130.8, .24); s(fade(noisebed(.8, 400, 6000), .5, .004), 134.6, .5)
# --------------------------------------------------------- 136-150 difüzyon: gürültü çekilir, altından tema çıkar
L = 3.6; n = int(L*SR); t = tvec(n); nz = rng.standard_normal((2, n)); lev = np.clip(1-(t-.7)/2.55, 0, 1)**1.3
x = np.stack([sweep_filter(c, 350+9000*lev, "lowpass", .7) for c in nz]); s(x*lev*np.clip(t/.02, 0, 1), 136, .34)
p = pad_chord(["G2", "D3", "G3", "B3", "D4", "A4"], L+.7, (300, 3800), attack=.02, release=.25); t2 = tvec(p.shape[1]); m(p*np.clip((t2-.9)/2.2, 0, 1), 136, .70)
for i in range(22): s(tick(2200+300*(i % 3), .004), 136.3+1.5*i/22, .42, .1)
for u, nn in [(139.5, "D5"), (140.25, "B4"), (141, "G4"), (141.75, "D4"), (142.5, "D5")]: v(bell(nn, 2.2, .8), u, .12+.05*(u-139))
n = int(1.3*SR); t = tvec(n); purr = filt(rng.standard_normal(n), "bandpass", [70, 420])*(.5+.5*np.sin(2*np.pi*25*t))**2*(.6+.4*np.sin(2*np.pi*.8*t)); s(fade(purr, .3, .3), 141.9, 1.1); s(fade(riser(.7), .1, .003), 143.6, .42)
for d_ in range(5):
    u = 145+d_; m(kick(), u, .7+.06*d_); v(boom(.9, 100, 45, .2), u, .35+.13*d_); m(pad_chord([["G3", "B3"], ["A3", "D4"], ["B3", "E4"], ["D4", "F#4", "A4"], ["G3", "B3", "D4", "G4", "D5"]][d_], .42 if d_ < 4 else .5, (1500+900*d_, 700+500*d_), attack=.004, release=.06), u, .40+.06*d_)
    if d_: m(clap(), u+.5, .14+.07*d_)
    for k in range([3, 7, 14, 24, 40][d_]): s(pop(["D5", "G5", "B5", "D6", "E6", "G6"][int(r_.integers(6))], .07), u+r_.random()*(.9 if d_ < 4 else .5), .10, r_.random()*2-1)
s(whoosh(.4, 3500, 400), 149.4, .3)
# --------------------------------------------------------- 150-166 bugün: tema bütün gücüyle
for b in range(151, 160):
    c = ["G", "C", "Em", "D", "G"][((b-150)//2) % 5]; g = .55+.30*(b-150)/10; m(kick(), b, g); m(hat(True), b+.5, .16)
    if b % 2 == 1: m(clap(), b, .32)
    for q in (.25, .5, .75): m(bass_note(BASS[c], .12, 500+60*(b-150)), b+q, .50)
for i, c in enumerate(["G", "C", "Em", "D", "G"]): x = pad_chord(CH[c]+["D5"], 1., (700+700*i, 1300+900*i), attack=.01, release=.05); m(x*sidechain([0, .5], x.shape[1], .7, .12), 150+2*i, .50)
for b, n, L in DAISY[:-1]: v(fm(n[:-1]+str(int(n[-1])+(1 if b > 5 else 0)), .3+L*.35, 2.6, 1., .3, .2), 151+b, .26); m(pluck([n], .25, 4200), 151+b, .26)
r_ = np.random.default_rng(150); u = 150.2
while u < 155.4: s(tick(1700+1800*r_.random(), .004), u, .20+.18*r_.random(), r_.random()*.6-.3); u += .07+.10*r_.random()
s(pop("D5", .2), 151, .4); s(whoosh(1.7, 300, 3000, .6), 155.8, .30)
for u, g in [(157, .8), (157.5, 1.)]: v(boom(1.2, 110, 40, .3), u, g*.7); s(clap(), u, .3)
s(whoosh(1.0, 2600, 260, .3), 160.4, .45); v(boom(2.4, 110, 32, .7), 160, .9); s(crash(1.8), 160, .24)
for b in range(160, 165):
    c = ["G", "G", "C", "D", "G"][b-160]; m(kick(), b, .85); m(clap(), b+.5, .22) if b % 2 else None; m(hat(True), b+.5, .2)
    for q in (.25, .5, .75): m(bass_note(BASS[c], .12, 900), b+q, .55)
    x = pad_chord(CH[c]+["B4", "D5", "G5"], .5, (5200, 4200), attack=.005, release=.03); m(x*sidechain([0], x.shape[1], .6, .1), b, .60)
    for q in range(8): m(pluck([["D6", "B5", "G5", "D5"][q % 4]], .16, 5200), b+q*.125, .17, (-1)**q*.7)
for u, n in [(160, "D5"), (161.5, "B4"), (163, "G4"), (164, "D5")]: v(fm(n, 1., 3., 1., .5, .3), u, .34); v(fm(n[:-1]+str(int(n[-1])+1), 1., 2., 1., .4, .2), u, .18)
r_ = np.random.default_rng(77)
for k in range(90): s(tick(2500+4000*r_.random(), .004), 160.5+3.6*r_.random(), .10, r_.random()*2-1)
n = int(.72*SR); f = np.geomspace(500, 38, n); s(fade(np.sin(2*np.pi*np.cumsum(f)/SR)+.4*saw(f, n), .02, .02), 164.56, .34); s(whoosh(.7, 5000, 180, .5), 164.6, .45)
# --------------------------------------------------------- 166-180 son nokta
v(pop("G4", .3), 166, .35)
for u, n in [(168, "D5"), (169, "B4"), (170, "G4"), (171, "D4")]: v(sine(n, 1.6, .45), u, .52); s(pop(n, .16), u, .32); m(fm(n[:-1]+str(int(n[-1])-1), .8, .8, 2., .4), u, .16)
s(whoosh(.35, 1800, 500), 171.9, .14); v(boom(2.6, 75, 34, .8), 172.5, .75); s(pop("A4", .25), 172.5, .4)
v(fade(pad_chord(["D3", "A3", "C4", "E4"], 2.6, (900, 500), attack=.05, release=.9), .02, .9), 172.5, .30); v(bell("A5", 3., 1.), 172.5, .16)
for u in (174, 175, 176): m(filt(boom(.5, 62, 42, .1), "lowpass", 140), u, .55)
v(sine("D6", 1.2, .35), 175, .12); L = 1.8; n = int(L*SR); s(fade(noisebed(L, 180, 1500), 1.3, .002), 176.4, .38); s(fade(np.sin(2*np.pi*np.cumsum(np.geomspace(49, 147, n))/SR), 1.2, .003), 176.4, .30)

# --------------------------------------------------------- miks
N = int(DUR*SR); big = reverb(V_.x, .55, length=3.0, decay=.85); x = shelf(M_.x, 1800, 7)*.78 + shelf(S_.x, 1800, 2.5)*.86 + shelf(big, 1800, 3)*.80; x = reverb(x, .07, length=1.2, decay=.25)[:, :N]
x = np.stack([filt(filt(c, "highpass", 28), "lowpass", 17000) for c in x])
e = env_follow(np.abs(x).max(0), .004, .16); th = .62; gr = np.where(e > th, (th/np.maximum(e, 1e-9))**.55, 1.); x = x*gr; x = np.tanh(x*1.05)
fo = np.ones(N); fo[-int(.012*SR):] = np.linspace(1, 0, int(.012*SR)); x *= fo; lim = x
import subprocess
def write(p, y): wf.write(p, SR, (np.clip(y, -1, 1).T*32767).astype(np.int16))
g = 1.
for _ in range(4):
    y = limit(x*g, -1.3); write(HERE/"mix.wav", y); I, pk = ebur128(HERE/"mix.wav"); print(f"{I:.2f} LUFS  tepe {pk:.2f} dBTP"); g *= 10**((-14-I)/20)
    if abs(I+14) < .15: break
