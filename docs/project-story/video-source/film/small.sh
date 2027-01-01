#!/bin/bash
# small.sh film.mp4 : makes drive-around.mp4 (under 10 MB, GitHub's limit for uploaded videos) and film.gif for the README
set -euo pipefail
film=$1; c="crop=1920:804:0:110,scale=640:-2:flags=lanczos,fps=10"
for p in 1 2; do
  ffmpeg -v error -y -i "$film" -vf scale=1280:-2:flags=lanczos -c:v libx264 -preset slow -b:v 867k -pass $p -passlogfile two -pix_fmt yuv420p $([ $p = 1 ] && echo "-an -f null /dev/null" || echo "-c:a aac -b:a 112k -movflags +faststart drive-around.mp4")
done
ffmpeg -v error -y -ss 11.8 -t 2.8 -i "$film" -ss 30 -t 1.6 -i "$film" -ss 52.2 -t 2.2 -i "$film" -ss 64.3 -t 2.2 -i "$film" -filter_complex "[0]${c}[a];[1]${c}[b];[2]${c}[c];[3]${c}[d];[a][b][c][d]concat=n=4,split[x][y];[x]palettegen=max_colors=96[p];[y][p]paletteuse=dither=none" -an film.gif
