# PİVOT 3D pozisyon analizi

Kodla çizilen 3D reel (three.js, 1080x1920, 30 fps). İlk sahne: Galatasaray – Barcelona, Batrakov'un golü.

- `tracks.js`: oyuncu ve top konumları (metre), maç klibindeki saha çizgilerinden ölçüldü. Yaklaşıktır.
- `broadcast.json`: yayın kamerasının kare kare konumu; açılıştaki gerçek görüntü / çizim geçişi için.
- `player.js` oyuncu modeli ve pozlar, `world.js` stadyum, `film.js` kurgu, kamera ve altyazı, `audio.py` ses.
- `footage/` maç klibinin kareleridir, repoya eklenmez. Kareler yoksa `--nofootage` kullan.

`npm i && ./build.sh` iki sürümü `out/` içine yazar. Tek kare bakmak için: `./sheet.sh 1.2,7.5,10.5 3x1`

Oyuncu gövdesi `body/*.bin`: MakeHuman / MPFB2 verisinden (CC0) `body/build.py` ile üretilir; veri `anny` paketinin içinde gelir (`pip download anny --no-deps`, sonra `uv run body/build.py <anny/data/mpfb2>`). Forma, saç ve yüz `player.js` içinde boyanır. Modele tek başına bakmak için: `node model.cjs`. Belirli anlar için: `sh shots.sh 1.3,7.7`.

Seslendirme: `vo.mp3` (tek kayıt), `vo.py` cümleleri sahnelere yerleştirir ve `vo.json` yazar; altyazı, kurgu hızı (`warp`) ve `audio.py` hep bu dosyayı okur.
