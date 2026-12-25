import numpy as np
from unroll import *
from scipy.ndimage import median_filter as mf
q=np.load('un.npz');c,n,o,U,Z,T=[q[k] for k in('c','n','o','U','Z','T')];N=len(c)
# yellow line: DP on local contrast
v=(np.clip(U/55000,0,1)**.6*255);w=np.where((o>4)&(o<17),1,0)
k=v-0.5*(np.roll(v,5,1)+np.roll(v,-5,1));k=np.clip(k,-20,60)*w-1e3*(1-w)
C=k.copy()
for i in range(1,2*N):
    p=C[(i-1)%N];b=np.maximum(np.maximum(np.roll(p,1)-3,p),np.roll(p,-1)-3);C[i%N]=k[i%N]+b
j=int(C[N-1].argmax());path=np.zeros(N,int)
for i in range(2*N-1,-1,-1):
    path[i%N]=j
    p=C[(i-1)%N];cand=[j-1,j,j+1];j=cand[int(np.argmax([p[j-1]-3,p[j],p[j+1]-3]))]
yl=o[path];yl=gf(mf(yl,15,mode='wrap'),5,mode='wrap')
# wall inner face: innermost sample with T>0.6 below offset 4
wl=np.array([o[(T[i]>.55)&(o<yl[i]-6)].max() if ((T[i]>.55)&(o<yl[i]-6)).any() else np.nan for i in range(N)])
wl=np.interp(np.arange(N),np.flatnonzero(~np.isnan(wl)),wl[~np.isnan(wl)]);wl=gf(mf(wl,31,mode='wrap'),8,mode='wrap')+.25
wd=yl-wl
def at(o_):return np.array([np.interp(o_[i],o,Z[i]) for i in range(N)])
bank=np.degrees(np.arctan2(at(wl+2)-at(yl-1),wd-3))
print('plan width pct',np.percentile(wd,[1,10,50,90,99]))
for i in range(0,N,130):
    print(i,c[i].round().astype(int),'w%.1f bank%.1f slopew%.1f'%(wd[i],bank[i],wd[i]/np.cos(np.radians(bank[i]))))
Wl=c+n*wl[:,None];Y=c+n*yl[:,None]
L=lambda a:np.hypot(*np.diff(np.r_[a,a[:1]],axis=0).T).sum()
print('len wall',L(Wl),'yellow',L(Y),'mid',L((Wl+Y)/2),'15ft(slope) from wall',L(c+n*(wl+4.57*np.cos(np.radians(np.clip(bank,0,40))))[:,None]),'2.5mi=4023.4')
np.savez('oval.npz',wall=Wl,yel=Y,bank=bank,n=n,wd=wd)
