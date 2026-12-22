# NOKTA

90 saniyede yapay zekânın hikâyesi. Bütün film kod: görüntü canvas, müzik ve sesler Python ile sentez.
Tek bir nokta, Turing'in 1950'deki sorusunun soru işaretinden kopar ve her çağın makinesine dönüşür.

- `out/NOKTA_16x9.mp4`, `out/NOKTA_9x16.mp4`: bitmiş film
- `film/film.js`: sahneler. Film zamanın saf fonksiyonudur: `window.seek(t)`
- `film/engine.js`: yazı, nokta deseni, 3B izdüşüm
- `film/audio/score.py`: müzik ve efektler (120 bpm, 180 vuruş)
- `film/bake/`: filmdeki ağları gerçekten eğiten kod. Sonuçlar `film/data/` içinde

## Yeniden üretmek

Playwright, ffmpeg ve Python (numpy, scipy, librosa) gerekir.

```
python film/audio/score.py
node tools/film.mjs mosaic && node tools/film.mjs mosaic --f 9x16
node tools/film.mjs render v.mp4            # dikey için: --f 9x16
ffmpeg -i v.mp4 -i film/audio/mix.wav -c:v copy -c:a aac -b:a 320k out/NOKTA_16x9.mp4
```

Tek kare ya da şerit bakmak için: `node tools/film.mjs sheet 98,99,100 kare.png` (sayılar vuruş).

## Veriler

MNIST rakamları, 1GFL protein yapısı (PDB), AlphaGo–Lee Sedol 2. oyun, Deep Blue–Kasparov 1997 6. oyun.
Şarkı: Daisy Bell (Harry Dacre, 1892), kamu malı. Yazı tipleri: Gabarito ve JetBrains Mono (OFL).
