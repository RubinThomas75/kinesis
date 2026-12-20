import numpy as np
d=np.loadtxt('track.txt')
f=d[:,0]; top=d[:,1]
REST=554.0
def sim(g,e,y0,t0,stop=0.5):
    # returns top-y per frame; height h above rest
    out=[]
    for fr in f:
        t=fr/60.0+t0
        h0=REST-y0
        T=np.sqrt(2*h0/g)
        if t<T: out.append(y0+0.5*g*t*t); continue
        t-=T; v=g*T*e
        y=REST
        while True:
            fl=2*v/g
            if v<stop or fl<=0: y=REST;break
            if t<fl: y=REST-(v*t-0.5*g*t*t);break
            t-=fl; v*=e
        out.append(y)
    return np.array(out)
best=None
for g in np.arange(2000,2600,10):
  for e in np.arange(0.80,0.87,0.0025):
    for t0 in [0,0.005,0.01,0.015,0.02]:
      r=sim(g,e,122.0,t0)
      err=((r-top)**2).mean()
      if best is None or err<best[0]: best=(err,g,e,t0)
print(best)
