#!/bin/bash
# small.sh film.mp4 : makes drive-around.mp4 (under 10 MB, GitHub's limit for uploaded videos) and film.gif for the README
set -euo pipefail
film=$1; c="crop=1920:804:0:110,scale=640:-2:flags=lanczos,fps=10"
for p in 1 2; do
  ffmpeg -v error -y -i "$film" -vf scale=1280:-2:flags=lanczos -c:v libx264 -preset slow -b:v 475k -pass $p -passlogfile two -pix_fmt yuv420p $([ $p = 1 ] && echo "-an -f null /dev/null" || echo "-c:a aac -b:a 112k -movflags +faststart drive-around.mp4")
done
ffmpeg -v error -y -ss 11 -t 4 -i "$film" -ss 22.1 -t 1.2 -i "$film" -ss 34.5 -t 2.6 -i "$film" -ss 60.8 -t 3.4 -i "$film" -ss 103.4 -t 5.6 -i "$film" -filter_complex "[0]${c}[a];[1]${c}[b];[2]${c}[c];[3]${c}[d];[4]${c}[e];[a][b][c][d][e]concat=n=5,split[x][y];[x]palettegen=max_colors=256[p];[y][p]paletteuse=dither=none:diff_mode=rectangle" -an film.gif
