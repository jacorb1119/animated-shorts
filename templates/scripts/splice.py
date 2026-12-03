# Replace frames of a video with PNG stills (name = 4-digit frame number) and mux the audio, streaming (no frame dump).
# Usage: python3 scripts/splice.py <video.mp4> <stillsDir> <audio.wav> <out.mp4>
import sys, os, subprocess, numpy as np
from PIL import Image
vid, sd, wav, out = sys.argv[1:5]
pr = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", vid], capture_output=True, text=True).stdout.strip().split(",")
W, H = int(pr[0]), int(pr[1])
fix = {int(f[:4]): os.path.join(sd, f) for f in os.listdir(sd) if f.endswith(".png") and "tmp" not in f} if os.path.isdir(sd) else {}
dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", vid, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-i", wav,
    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-pix_fmt", "yuv420p", "-color_primaries", "bt709",
    "-color_trc", "bt709", "-colorspace", "bt709", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
n = 0
while True:
    b = dec.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    if n in fix: b = np.asarray(Image.open(fix[n]).convert("RGB").resize((W, H))).tobytes()
    enc.stdin.write(b); n += 1
enc.stdin.close(); enc.wait()
print(f"{n} frames, replaced {len([k for k in fix if k < n])}")
