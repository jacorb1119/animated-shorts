# Per-frame "is anything sharp?" check: 98th percentile of 32-px tile Laplacian energy above the caption band.
# usage: python3 sharpness.py video.mp4 out.npy ; then compare each shot median to the video median (< 0.55x = soft shot).
import sys, subprocess, numpy as np
from scipy import ndimage
vid=sys.argv[1]; W,H=540,960
p=subprocess.Popen(["ffmpeg","-v","error","-i",vid,"-vf",f"scale={W}:{H}","-f","rawvideo","-pix_fmt","gray","-"],stdout=subprocess.PIPE)
vals=[]
while True:
    b=p.stdout.read(W*H)
    if len(b)<W*H: break
    a=np.frombuffer(b,np.uint8).reshape(H,W).astype(np.float32)
    a=a[:1250*H//1920]  # ignore the caption band
    lap=np.abs(ndimage.laplace(a))
    # sharpest 2% of 32px tiles: is ANYTHING crisp?
    L=lap[:lap.shape[0]//32*32,:W//32*32]; t=L.reshape(L.shape[0]//32,32,W//32,32).mean(axis=(1,3))
    vals.append(np.percentile(t,98))
v=np.array(vals); np.save(sys.argv[2],v)
print(len(v), 'median', round(float(np.median(v)),2))
