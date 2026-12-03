# Finds frames the software renderer garbled into a tiled pattern (a rendered frame repeats itself vertically).
# Usage: python3 scripts/glitch_detect.py <video.mp4> <out.txt> [skip=121,...]  -> comma list of bad frames in out.txt
import sys, subprocess, numpy as np
vid, out = sys.argv[1], sys.argv[2]
skip = set(int(x) for x in sys.argv[3].split(",")) if len(sys.argv) > 3 and sys.argv[3] else set()
W, H = 180, 320
p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", vid, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"], stdout=subprocess.PIPE)
bad, i = [], 0
while True:
    b = p.stdout.read(W * H)
    if len(b) < W * H: break
    a = np.frombuffer(b, np.uint8).reshape(H, W).astype(np.float32)
    base = np.abs(a - a.mean()).mean() + 1e-3
    vy = min(np.abs(a[:-s] - a[s:]).mean() for s in range(25, 200, 2)) / base
    if vy < 0.2 and i not in skip: bad.append(i)   # good frames score >= 0.38, garbled ones <= 0.05
    i += 1
open(out, "w").write(",".join(map(str, bad)))
print(f"{i} frames, {len(bad)} garbled: {bad[:40]}{' ...' if len(bad) > 40 else ''}")
