import numpy as np
from PIL import Image
out=[]
for i in range(1,481):
    im=np.array(Image.open(f'all/{i:04d}.png').convert('RGB')).astype(int)
    sub=im[:618]
    m=(sub[:,:,2]>120)
    ys,xs=np.nonzero(m)
    out.append((i-1,ys.min(),ys.max(),xs.min(),xs.max(),(ys.min()+ys.max())/2,xs.max()-xs.min()+1,ys.max()-ys.min()+1))
for o in out: print(*o)
