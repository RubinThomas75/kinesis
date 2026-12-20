import numpy as np, glob, math
from PIL import Image
fs=sorted(glob.glob('full/*.png'))
im=np.asarray(Image.open(fs[0]).convert('RGB')).astype(int)
print('bg',im[5,5], im[700,1270])
rows=[]
for i,f in enumerate(fs):
    a=np.asarray(Image.open(f).convert('RGB')).astype(int)
    m=(a[:,:,2]>200)&(a[:,:,0]<140)  # blue bob
    ys,xs=np.nonzero(m)
    cx,cy=xs.mean(),ys.mean()
    rows.append((i,cx,cy,len(xs)))
px,py=640,144
for i,cx,cy,n in rows:
    dx,dy=cx-px,cy-py
    rows_=0
    print(i,round(cx,1),round(cy,1),n,round(math.hypot(dx,dy),1),round(math.degrees(math.atan2(dx,dy)),2))
