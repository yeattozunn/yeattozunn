#!/bin/sh
set -e
uv run -q audio.py; rm -rf out/fr out/fr_nf
node render.cjs
node render.cjs --nofootage --to 1.1
for f in out/fr/*.jpg; do b=$(basename $f); [ -e out/fr_nf/$b ] || cp $f out/fr_nf/$b; done
enc(){ ffmpeg -v error -y -framerate 30 -i $1/%04d.jpg -i out/audio.wav -af loudnorm=I=-14:TP=-1.5 -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart $2; }
enc out/fr out/80-santim.mp4; enc out/fr_nf out/80-santim-klipsiz.mp4
