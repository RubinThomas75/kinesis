import numpy as np, math
d=np.loadtxt('track.txt',skiprows=1)
th=np.radians(d[:,5]); 
def sim(k,c,t0,w0=0,dt=1/60,sub=20):
    out=[];t=t0;w=w0;h=dt/sub
    for i in range(len(th)):
        out.append(t)
        for _ in range(sub):
            # RK4
            f=lambda t,w:(w,-k*math.sin(t)-c*w)
            a1=f(t,w);a2=f(t+h/2*a1[0],w+h/2*a1[1]);a3=f(t+h/2*a2[0],w+h/2*a2[1]);a4=f(t+h*a3[0],w+h*a3[1])
            t+=h/6*(a1[0]+2*a2[0]+2*a3[0]+a4[0]);w+=h/6*(a1[1]+2*a2[1]+2*a3[1]+a4[1])
    return np.array(out)
from itertools import product
best=None
for k in np.linspace(5.5,7.0,31):
  for c in [0,0.005,0.01,0.015,0.02,0.03]:
    e=np.abs(sim(k,c,th[0])-th).max()
    if best is None or e<best[0]: best=(e,k,c)
print(best)
e,k,c=best
for k2 in np.linspace(k-0.05,k+0.05,21):
  for c2 in np.linspace(max(0,c-0.005),c+0.005,11):
    for t0 in th[0]+np.radians(np.linspace(-0.1,0.1,5)):
      e=np.degrees(np.abs(sim(k2,c2,t0)-th).max())
      if e<best[0]*57.3 if False else True:
        pass
      if best[0]>e/57.2958: best=(e/57.2958,k2,c2,t0)
print('final maxerr deg',np.degrees(best[0]),best[1:], 'L/g implied g=',best[1]*396)
