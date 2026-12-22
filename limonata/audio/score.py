# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""Limonata score: 120 BPM, F major, 28 beats. Offbeat uke, marimba, round bass; drops out for the slurp."""
import json, os, sys
from pathlib import Path
import numpy as np
import soundfile as sf
sys.path.insert(0, str(Path(os.environ["MOTION_REEL_SKILL"]) / "scripts"))
from dsp import *  # noqa: E402,F403

HERE = Path(__file__).resolve().parent
BPM, DUR = 120, 14.0
N = int(SR * DUR)
seed(7)
drums, uke, mar, low = (Bus(DUR, BPM) for _ in range(4))

def marimba(note, length=0.5):
    n = int(length * SR); t = tvec(n); f = hz(note)
    x = np.sin(2*np.pi*f*t)*np.exp(-t/0.16) + 0.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t/0.035)
    return x * (1 - np.exp(-t/0.001))

CH = {"F": ["F4", "A4", "C5"], "Dm": ["F4", "A4", "D5"], "Bb": ["F4", "Bb4", "D5"], "C": ["E4", "G4", "C5"]}
ROOT = {"F": "F2", "Dm": "D2", "Bb": "Bb1", "C": "C2"}
BARS = ["F", "Dm", "Bb", "C", None, "Bb", "F"]          # bar 5 = the slurp
MEL = {0: [(0,"C5"),(.5,"F5"),(1,"A5"),(1.5,"C6"),(2,"A5"),(3,"G5"),(3.5,"F5")],
       1: [(0,"D5"),(.5,"F5"),(1,"A5"),(2,"D6"),(2.5,"C6"),(3,"A5")],
       2: [(0,"Bb5"),(1,"D6"),(1.5,"C6"),(2,"Bb5"),(3,"F5"),(3.5,"G5")],
       3: [(0,"E5"),(.5,"G5"),(1,"C6"),(2,"D6"),(2.5,"C6"),(3,"G5"),(3.5,"E5")],
       5: [(0,"D6"),(.5,"D6"),(1,"F6"),(2,"C6"),(2.5,"E6"),(3,"G6")],
       6: [(0,"F6"),(.5,"C6"),(1,"A5"),(1.5,"C6"),(2,"F6")]}
kicks = []
for b, c in enumerate(BARS):
    B = b * 4
    if c is None:
        drums.add(kick(), B, 0.8); low.add(bass_note("F2", 0.3), B, 0.5)
        for k in range(4): drums.add(hat(), B + 3 + k / 4, 0.10 + 0.05 * k)
        continue
    for k in range(4):
        cc = "C" if (b == 5 and k >= 2) else c
        last = b == 6 and k >= 2
        if not last:
            drums.add(kick(soft=b == 0), B + k, 0.8); kicks.append((B + k) * 60 / BPM)
            if k % 2: drums.add(clap(True), B + k, 0.34)
            for h in (0.25, 0.5, 0.75): drums.add(hat(h == .5 and b > 1), B + k + h, 0.17 if h == .5 else 0.08, 0.3)
            low.add(bass_note(ROOT[cc], 0.26, 600), B + k, 0.42)
            if k % 2: low.add(bass_note(ROOT[cc], 0.12, 500), B + k + .5, 0.28)
            for i, nt in enumerate(CH[cc]):
                uke.add(ks_pluck(hz(nt), 0.35, 0.75, 0), B + k + .5 + i * .02, 0.30, -0.35)
        elif k == 2:
            drums.add(kick(), B + k, 0.8); low.add(bass_note("F2", 0.9, 500), B + k, 0.45)
            for i, nt in enumerate(CH["F"] + ["F5"]):
                uke.add(ks_pluck(hz(nt), 1.0, 0.75, 0), B + k + i * .04, 0.34, -0.2)
    for o, nt in MEL[b]:
        mar.add(marimba(nt), B + o, 0.32, 0.25)
        if b >= 5: mar.add(marimba(note_name(midi(nt) - 12)), B + o, 0.2, -0.1)
drums.add(crash(), 20, 0.18); drums.add(crash(), 22, 0.12)
g = sidechain(kicks, N, 0.3, 0.09)
wet = reverb((uke.x + mar.x)[:, :N], 0.14, length=0.9, decay=0.2)
bed = drums.x[:, :N] + low.x[:, :N] * g + wet * g
bed = bed / np.abs(bed).max() * 0.7
bed[:, -int(.25*SR):] *= np.linspace(1, 0, int(.25*SR))
sf.write(HERE / "music.wav", bed.T, SR, subtype="PCM_24")
grid = measure_beats(drums.x[:, :N].mean(axis=0), SR, BPM, n_beats=29)
print({k: grid[k] for k in ("bpm", "offset", "fit_residual_ms")})
grid.update(designed_bpm=BPM, downbeats=grid["beats"][::4])
(HERE.parent / "beats.json").write_text(json.dumps(grid, indent=1))
