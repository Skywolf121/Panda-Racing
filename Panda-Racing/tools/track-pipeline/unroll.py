import numpy as np
from frame import *
from scipy.interpolate import splprep,splev
from scipy.ndimage import map_coordinates as mc,gaussian_filter1d as gf
from PIL import Image
r=np.load('r2.npz');it,zg,top=r['it'],r['zg'],r['top']
def samp(a,x,y,o=1):return mc(a,[(y+HY)/RES-.5,(x+HX)/RES-.5],order=o,mode='nearest')
wx,wy=to_xy(W[:,0],W[:,1]);p=np.c_[wx,wy][:-1]
if __name__=='__main__':
    pp=np.r_[p,p[:1]];s=np.r_[0,np.cumsum(np.hypot(*np.diff(pp,axis=0).T))]
    S=np.arange(0,s[-1],1.);c=np.c_[np.interp(S,s,pp[:,0]),np.interp(S,s,pp[:,1])];c=gf(c,12,axis=0,mode='wrap')
    d=np.gradient(c,axis=0);d/=np.hypot(*d.T)[:,None];n=np.c_[-d[:,1],d[:,0]]
    if (n*c).sum()>0:n=-n   # inward
    print(len(S),s[-1], 'dir ccw?',)
    o=np.arange(-8,40,.25);X=c[:,None]+n[:,None]*o[None,:,None]
    U=samp(it,X[...,0],X[...,1]);Z=samp(zg,X[...,0],X[...,1]);T=samp(top,X[...,0],X[...,1],0)-Z
    np.savez('un.npz',c=c,n=n,o=o,U=U,Z=Z,T=T)
    img=np.vstack([(np.clip(U/55000,0,1)**.6*255).T,(np.clip(T,0,8)*31).T]).astype('u1')
    Image.fromarray(img).resize((2000,384*2)).save('un.png')
    for i in (0,600,1200,1800,2400,3000,3600): print(i,c[i].round(),np.round(Z[i][::8],2))
