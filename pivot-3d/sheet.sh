#!/bin/sh
# sheet.sh "times" cols
rm -f out/stills/*; node render.cjs --at "$1" && i=0; mkdir -p out/tmp; rm -f out/tmp/*; for t in $(echo $1|tr , ' '); do cp out/stills/s$(printf %.2f $t).jpg out/tmp/$(printf %03d $i).jpg; i=$((i+1)); done
ffmpeg -v error -y -framerate 1 -i out/tmp/%03d.jpg -vf "scale=${3:-480}:-2,tile=$2" -frames:v 1 -q:v 3 out/sheet.jpg
