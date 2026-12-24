import requests,json,io,numpy as np,laspy,sys
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
B='https://usgs-lidar-public.s3.us-west-2.amazonaws.com/FL_Peninsular_Volusia_2018/'
S=requests.Session();S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=24,max_retries=3))
m=S.get(B+'ept.json').json();print(m['srs'].get('horizontal'),m['bounds'],m['span'],m['points'],flush=True)
t=Transformer.from_crs(26917,3857,always_xy=True);ti=Transformer.from_crs(3857,26917,always_xy=True)
import os
AX=np.radians(float(os.environ.get("AX","0")))
CX,CY=493330.,3228508.
X0,X1,Y0,Y1=CX-1340,CX+1340,CY-1340,CY+1340
xs,ys=t.transform([X0,X1,X0,X1],[Y0,Y0,Y1,Y1]);bx=(min(xs),max(xs),min(ys),max(ys))
b=m['bounds'];size=b[3]-b[0]
def hit(k):
    d,x,y,z=map(int,k.split('-'));s=size/2**d
    return b[0]+x*s<bx[1] and b[0]+(x+1)*s>bx[0] and b[1]+y*s<bx[3] and b[1]+(y+1)*s>bx[2]
nodes={}
def hier(k):
    for q,n in S.get(B+f'ept-hierarchy/{k}.json').json().items():
        if hit(q):
            if n==-1:hier(q)
            elif n>0:nodes[q]=n
hier('0-0-0-0')
from collections import Counter
c=Counter()
for k,n in nodes.items():c[int(k.split('-')[0])]+=n
print(len(nodes),sorted(c.items()),flush=True)
def get(k):
    l=laspy.read(io.BytesIO(S.get(B+f'ept-data/{k}.laz').content))
    x=np.asarray(l.x);y=np.asarray(l.y);q=(x>bx[0])&(x<bx[1])&(y>bx[2])&(y<bx[3])
    if not q.any():return None
    x,y=ti.transform(x[q],y[q])
    x=x-CX;y=y-CY
    return np.c_[x,y,np.asarray(l.z)[q]].astype('f4'),np.asarray(l.intensity)[q],np.asarray(l.classification)[q].astype('u1'),(np.asarray(l.return_number)[q]).astype('u1')
with ThreadPoolExecutor(24) as ex:r=[q for q in ex.map(get,nodes) if q]
P,I,C,R=[np.concatenate([q[i] for q in r]) for i in range(4)]
print(P.shape,Counter(C.tolist()),np.percentile(I,[1,25,50,75,99]))
np.savez('/tmp/w/pc2.npz',P=P,I=I,C=C,R=R)
