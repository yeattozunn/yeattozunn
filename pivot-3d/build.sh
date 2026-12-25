#!/bin/sh
# full build; frames are overwritten in place, nothing is deleted
set -e
python3 vo.py; uv run -q audio.py; mkdir -p out/fr out/fr_nf
N=$(( $(nproc)/2 )); [ $N -lt 1 ] && N=1
node render.cjs --to 9.5 --jobs $N & A=$!
node render.cjs --from 9.5 --jobs $N & B=$!
wait $A; wait $B
node render.cjs --nofootage --to 1.7
for f in out/fr/*.jpg; do b=$(basename $f .jpg); [ $(expr $b + 0) -lt 51 ] || cp $f out/fr_nf/; done
enc(){ ffmpeg -v error -y -framerate 30 -i $1/%04d.jpg -i out/audio.wav -af loudnorm=I=-14:TP=-1.5 -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart $2; }
enc out/fr out/80-santim-v4.mp4 & A=$!
enc out/fr_nf out/80-santim-v4-klipsiz.mp4 & B=$!
wait $A; wait $B
