#!/usr/bin/env bash
# One command for the final video: chunked render -> join -> find garbled frames -> re-render them as stills (repeat
# until clean) -> splice + mux the mix -> frame-by-frame QA.
# Usage: COMP=<Composition> scripts/final.sh <outDir> <mix.wav> [scale=1 (1080x1920) | 4/3 (1440x2560)] [skipFrames=121 (planned flash)]
set -euo pipefail
OUT=${1:?outDir}; WAV=${2:?mix.wav}; SCALE=${3:-1}; SKIP=${4:-121}
# QUALITY=fast for a quicker final (no MSAA, one lens pass); CAPTIONS=0 to burn no captions
export QUALITY=${QUALITY:-final}
export REMOTION_TMP=${REMOTION_TMP:-/root/rtmp}
cd "$(dirname "$0")/.."
node scripts/render_chunks.mjs "$OUT/chunks" "$SCALE" 150 2>&1 | grep -e chunk -e "ALL DONE"
ls "$OUT"/chunks/c_*.mp4 | sed "s/^/file '/; s/$/'/" | sed "s|file '$OUT/|file '|" > "$OUT/list.txt"
(cd "$OUT" && ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy video.mp4)
cp "$OUT/video.mp4" "$OUT/work.mp4"
for pass in 1 2 3 4; do
  python3 scripts/glitch_detect.py "$OUT/work.mp4" "$OUT/bad.txt" "$SKIP"
  [ -s "$OUT/bad.txt" ] || break
  rm -rf "$OUT/refix_$pass"; node scripts/refix.mjs "$OUT/refix_$pass" "$OUT/bad.txt" "$SCALE" 2>&1 | grep "ALL DONE"
  mkdir -p "$OUT/refix"; cp "$OUT/refix_$pass"/*.png "$OUT/refix/"
  python3 scripts/splice.py "$OUT/video.mp4" "$OUT/refix" "$WAV" "$OUT/work_a.mp4" && ffmpeg -v error -y -i "$OUT/work_a.mp4" -map 0:v -c copy "$OUT/work.mp4"
done
python3 scripts/splice.py "$OUT/video.mp4" "$OUT/refix" "$WAV" "$OUT/final.mp4"
[ -f "$OUT/shots.json" ] && python3 scripts/short_qa.py "$OUT/final.mp4" "$OUT/qa" "$OUT/shots.json" | sed -n 1,6p || python3 scripts/short_qa.py "$OUT/final.mp4" "$OUT/qa" | sed -n 1,6p
echo "FINAL: $OUT/final.mp4"
