import numpy as np
from PIL import Image
im=np.array(Image.open('all/0001.png').convert('RGB')).astype(int)
print('bg corner',im[5,5],im[700,1270],im[360,100])
# line
for y in range(600,640):
    r=im[y,640]
    if abs(r-im[5,5]).sum()>20: print('line y',y,r)
row=None
ys=[y for y in range(600,640) if abs(im[y,640]-im[5,5]).sum()>20]
y0=ys[len(ys)//2]
xs=[x for x in range(1280) if abs(im[y0,x]-im[5,5]).sum()>20]
print('line x',xs[0],xs[-1])
print('ball pixels samples')
for y in range(115,200,8): print(y,im[y,640])
for x in range(600,690,8): print(x,im[155,x])
