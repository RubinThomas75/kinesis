import numpy as np, glob
from PIL import Image
errs=[];diffs=[]
for i in range(1,481):
    a=np.asarray(Image.open(f'full/{i:03d}.png').convert('RGB')).astype(int)
    b=np.asarray(Image.open(f'out/{i:03d}.png').convert('RGB')).astype(int)
    def c(x):
        m=(x[:,:,2]>200)&(x[:,:,0]<140); ys,xs=np.nonzero(m); return xs.mean(),ys.mean(),len(xs)
    ca,cb=c(a),c(b)
    errs.append((np.hypot(ca[0]-cb[0],ca[1]-cb[1]),ca[2],cb[2]))
    diffs.append(np.abs(a-b).mean())
e=np.array(errs)
print('pos err px mean/max',e[:,0].mean(),e[:,0].max(),'area orig/mine',e[:,1].mean(),e[:,2].mean())
print('mean abs pixel diff',np.mean(diffs),max(diffs))
