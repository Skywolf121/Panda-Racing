import numpy as np,sys
from PIL import Image
from frame import *
from scipy.ndimage import distance_transform_edt as edt
d=np.load('/tmp/w/pc2.npz');P,I,C=d['P'],d['I'],d['C']
P2=P[:,:2];x=-P[:,0]*ca-P[:,1]*sa;y=-P[:,0]*sa+P[:,1]*ca
RES=.5;W,H=int(2*HX/RES),int(2*HY/RES)
q=(abs(x)<HX-.01)&(abs(y)<HY-.01)&(C!=7)&(C!=18);x,y,z,I,C=x[q],y[q],P[q,2],I[q].astype('f4'),C[q]
k=((y+HY)/RES).astype(int)*W+((x+HX)/RES).astype(int);del P,P2,d
def mean(m,v):
    n=np.bincount(k[m],minlength=W*H);s=np.bincount(k[m],v[m],minlength=W*H)
    return np.where(n>0,s/np.maximum(n,1),np.nan).reshape(H,W).astype('f4')
def fill(a):
    i=edt(np.isnan(a),return_distances=False,return_indices=True);return a[tuple(i)]
g=(C==2)|(C==9)|(C==20)
it=mean(g,I);zg=mean(g,z);gap=np.isnan(it)
top=np.full(W*H,-99.,'f4');np.maximum.at(top,k,z);top=top.reshape(H,W)
ta=mean(np.ones(len(k),bool),I)
bld=(np.bincount(k[C==6],minlength=W*H)>0).reshape(H,W);wat=(np.bincount(k[C==9],minlength=W*H)>0).reshape(H,W)
np.savez('/tmp/w/r2.npz',it=fill(it),zg=fill(zg),gap=gap,top=top,ta=fill(ta),bld=bld,wat=wat)
v=(np.clip(fill(it)/55000,0,1)**.6*255).astype('u1');Image.fromarray(v).save('/tmp/w/i2.png')
v=(np.clip(fill(ta)/55000,0,1)**.6*255).astype('u1');Image.fromarray(v).save('/tmp/w/ia2.png')
h=np.where(top<-50,0,top-fill(zg));Image.fromarray((np.clip(h/30,0,1)**.5*255).astype('u1')).save('/tmp/w/h2.png')
for n in ('i2','h2'): Image.open(f'/tmp/w/{n}.png').resize((2100,1600)).save(f'/tmp/w/{n}s.png')
