#!/bin/sh
# ./shots.sh 1.2,3.4,... -> out/sh.jpg contact sheet of exactly those times
node render.cjs --at "$1" || exit 1
set --  $(echo "$1" | tr ',' ' '); I=""; F=""; n=0
for t in "$@"; do I="$I -i out/stills/s$(printf %.2f $t).jpg"; F="$F[$n]scale=400:-1[a$n];"; n=$((n+1)); done
L=""; i=0; while [ $i -lt $n ]; do L="$L[a$i]"; i=$((i+1)); done
ffmpeg -v error -y $I -filter_complex "$F${L}concat=n=$n:v=1,tile=6x$(((n+5)/6))" -frames:v 1 -q:v 2 out/sh.jpg
