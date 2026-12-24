import json,numpy as np,shapely
from pyproj import Transformer
from shapely.geometry import shape
t=Transformer.from_crs(4326,26917,always_xy=True)
wall=max([r for r in json.load(open('/tmp/w/ov_infrastructure.json')) if r['class']=='wall'],key=lambda r:shape(r['geometry']).length if shape(r['geometry']).geom_type=='LineString' else 0)
W=np.array(shape(wall['geometry']).coords);W=np.c_[t.transform(W[:,0],W[:,1])]
d=np.diff(W,axis=0);L=np.hypot(*d.T)
# longest straight run on SE side
if __name__=='__main__':
    for i in np.argsort(-L)[:8]: print(round(L[i]),W[i],W[i+1],np.degrees(np.arctan2(*(d[i][::-1]))))
CX,CY=493330.,3228508.
A=np.radians(53.9);ca,sa=np.cos(A),np.sin(A)
def to_xy(E,N):  # metres: x right (T1 side), y down (frontstretch)
    a=E-CX;b=N-CY;return -a*ca-b*sa, -a*sa+b*ca
HX,HY,RES=1050.,800.,.5
