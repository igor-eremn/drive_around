"""Counts flashes as in WCAG 2.3.1: pairs of opposing changes of 10% relative luminance, in a quarter of a third of the picture, within any second."""
import subprocess, sys
import numpy as np
W,H=96,54
raw=subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-vf",f"scale={W}:{H}:flags=area","-f","rawvideo","-pix_fmt","rgb24","-"],capture_output=True).stdout
v=np.frombuffer(raw,np.uint8).reshape(-1,H*W,3)/255
L=np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722])
n=len(L); ext=L[0].copy(); way=np.zeros(H*W,int); ev=np.zeros((n,H*W),bool)
for i in range(1,n):
    x=L[i]
    up=(x-ext>=.1)&(ext<.8)&(way!=1); dn=(ext-x>=.1)&(x<.8)&(way!=-1)
    ev[i]=up|dn
    way[up]=1; way[dn]=-1
    ext=np.where(up|dn,x,np.where(way==1,np.maximum(ext,x),np.where(way==-1,np.minimum(ext,x),ext)))
share=ev.mean(1)
hits=[i for i in range(n) if share[i]>=.0833]  # a quarter of a 10 degree field is about 8% of the whole picture
worst=sorted(((sum(1 for j in hits if i<=j<i+30)/2,round(i/30,2)) for i in hits),reverse=True)
print("most flashes in a second:",worst[:1]); print([w for w in worst if w[0]>3][:40])
