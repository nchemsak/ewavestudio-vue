#!/bin/bash
# enc.sh OUT LUFS RATE WAV...: each clip at one loudness (a gain and a limiter at -1 dB), as MP3 (a page can be shared with MP3 or WAV, not M4A)
O=$1; T=$2; R=$3; shift 3; mkdir -p "$O"
one() { l=$(ffmpeg -hide_banner -nostats -i "$4" -af ebur128 -f null - 2>&1 | grep -E "^ +I:" | tail -1 | awk '{print $2}'); g=$(python3 -c "print(round($2-($l),2))"); ffmpeg -v error -y -i "$4" -af "volume=${g}dB,alimiter=limit=0.89:level=false:attack=2:release=80" -c:a libmp3lame -b:a "$3" "$1/$(basename "${4%.wav}" | tr '@' '-').mp3"; }
export -f one; printf '%s\n' "$@" | xargs -P 4 -I{} bash -c 'one "$@"' _ "$O" "$T" "$R" {}
