import numpy as np,cv2,json,shapely
from classify import *
from scipy.ndimage import distance_transform_edt as edt,maximum_filter,gaussian_filter
from skimage.measure import find_contours
from shapely.geometry import Polygon,LineString,Point
from PIL import Image
from collections import Counter
c=np.load('cls.npz');B,water,grass,tree,apron,ped,h,V=[c[k].copy() for k in('B','water','grass','tree','apron','ped','h','V')]
C=np.load('course.npz')
pitz=rast([Polygon([(-150,396),(258,396),(258,406.2),(-150,406.2)])]);B&=~pitz;tree&=~pitz
ringz=rast([LineString(C['wall'][i:i+60]).buffer(5.5) for i in range(0,len(C['wall'])-1,58)]);tree&=~ringz
garz=rast([Polygon([(-60,226),(200,226),(200,340),(-60,340)]),Polygon([(-430,226),(-160,226),(-160,275),(-430,275)])]);fake=garz&tree&(h<5.4);fake=cv2.dilate(fake.astype('u1'),K(3))>0;tree&=~fake;zz=fake|pitz|ringz
grass&=~(zz&((np.nan_to_num(V)<165)|fake|pitz))
inf=geo('infrastructure');wt=geo('water');bd=geo('building');lu=geo('land_use');sg=geo('segment')
sm=cv2.GaussianBlur(V,(0,0),2)
# --- grass clean-up
mg=rast([g for q,g in lu if q['class']=='grass'])
road_mask=rast([Polygon(p) for p in ([(478,112),(540,55),(592,2),(618,18),(560,105),(498,168),(446,180),(436,115)],[(40,118),(395,118),(410,180),(60,184),(20,150)],[(90,-20),(455,-12),(500,10),(440,72),(360,92),(355,10)])])
pondpave=rast([Polygon([(238,12),(345,12),(345,50),(240,50)])])
grass|=(mg&(sm>150)&~B&~water)
grass|=(road_mask&~B&~water&((sm>112)|rast([Polygon([(478,112),(540,55),(592,2),(618,18),(560,105),(498,168),(446,180),(436,115)])])))
# keep the actual blacktop of the loop
rc=C['R'];rl=rast([LineString(rc[i:i+60]).buffer(1) for i in range(0,len(rc)-1,58)])
dark=op((V<95)&~gap,2);grass&=~(cv2.dilate(rl.astype('u1'),K(8))>0)|~dark
pave=~grass&~water
small=area(pave,1)&~area(pave,60*4);grass|=(small&~zz);pave=~grass&~water
pave=op(pave|B,1)&~water;pave=area(pave,240)
grass=~pave&~water
# --- textures
rng=np.random.default_rng(4)
def lerp(v,xs,cs):return np.stack([np.interp(v,xs,[k[i] for k in cs]) for i in range(3)],-1).astype('u1')
def inpaint(img,ok):
    i=edt(~ok,return_distances=False,return_indices=True);return img[tuple(i)]
gz=cv2.GaussianBlur(V,(0,0),1.2);noise=cv2.resize(rng.normal(0,1,(400,525)).astype('f4'),(W_,H_),interpolation=cv2.INTER_CUBIC)
G=lerp(gz+noise*5,[110,160,190,212,235],[(112,104,70),(112,118,68),(92,120,62),(80,114,56),(98,130,68)])
G=inpaint(G,grass&~tree);far=edt(~grass)>4;G[far]=(90,116,62);G=cv2.GaussianBlur(G,(0,0),1)
Pv=V.copy();Pv[gap&(h>1)]=np.nan
P=np.where(np.isnan(Pv),118,Pv)
Pcol=lerp(P,[40,75,95,120,150,172,200,240],[(34,36,41),(46,49,55),(66,70,77),(98,102,108),(130,132,134),(158,157,152),(212,212,208),(245,245,240)])
con=ped&(h<2);Pcol[con]=lerp(P,[60,120,170,215],[(120,100,82),(168,146,122),(200,180,154),(222,206,184)])[con]
dp=edt(pave|B);wide=cv2.dilate((dp>3.5).astype('u1'),K(4))>0;ok=pave&~B&~gap&(h<1.0)&((dp>2.6)|~wide);Pcol=inpaint(Pcol,ok);far=(edt(pave|0)if 0 else edt(~pave))>3;Pcol[far]=(98,102,108);hid=edt(B)>4;Pcol[hid]=(98,102,108)
# roofs: hillshade
zt=np.load('r2.npz')['top'].copy();zt=inpaint(zt,zt>-50);zt=cv2.medianBlur(zt.astype('f4'),5)
gy,gx=np.gradient(cv2.GaussianBlur(zt,(0,0),.8),.5);sh=np.clip(1+(-gx*.45-gy*.6)/np.sqrt(1+gx**2+gy**2),.45,1.4)
Vt=c['Vt'];roofb=cv2.GaussianBlur(Vt,(0,0),1.5)
R=lerp(roofb,[20,90,150,210],[(84,90,100),(134,140,149),(172,177,184),(198,202,207)])
R=np.clip(R*sh[...,None],0,255).astype('u1');R=inpaint(R,B)
near=edt(~B)<4
GR=np.where(near[...,None],R,G)
Image.fromarray(GR).save('texA.webp',quality=62,method=6);Image.fromarray(Pcol).save('texB.webp',quality=66,method=6)
import os;print('tex',os.path.getsize('texA.webp'),os.path.getsize('texB.webp'))
# --- vector polygons
def polys(m,sig,tol,mn):
    f=np.pad(cv2.GaussianBlur(m.astype('f4'),(0,0),sig),1);out=[]
    for k in find_contours(f,.5):
        p=(k[:,::-1]-1+.5)*RES-[HX,HY]
        if len(p)<4:continue
        g=Polygon(p)
        if g.area<mn:continue
        g=LineString(p).simplify(tol);out.append(np.array(g.coords))
    return out
pv=polys(pave,1.0,.13,6);print('pave rings',len(pv),sum(map(len,pv)))
wa=[]
for q,g in wt:
    if q['subtype'] in('water','lake','pond','reservoir') :
        for p in getattr(g,'geoms',[g]):
            if p.geom_type=='Polygon' and p.area>40 and abs(p.centroid.x)<1100 and abs(p.centroid.y)<850: wa.append(np.array(p.exterior.simplify(.3).coords))
bl=[]
n,l,s,_=cv2.connectedComponentsWithStats(B.astype('u1'),connectivity=4)
for p in polys(B,.9,.45,18):
    g=Polygon(p).buffer(0);
    if g.is_empty:continue
    m=rast([g.buffer(-.7)] if g.geom_type=='Polygon' else list(g.geoms));hh=h[m&B]
    if len(hh)<8:continue
    bl.append((p,float(np.percentile(hh,60)),g.area))
print('bld',len(bl),sorted([(round(a),round(b)) for _,b,a in bl])[-6:])
# --- trees
ch=cv2.GaussianBlur(np.where(tree,h,0).astype('f4'),(0,0),1.6);mx=(maximum_filter(ch,11)==ch)&(ch>2.2)&tree
D=edt(tree)*RES;ty,tx=np.nonzero(mx);tr=[(x*RES-HX,y*RES-HY,float(np.clip(D[max(0,y-3):y+4,max(0,x-3):x+4].max()*1.35,1.6,6)),float(h[y,x])) for y,x in zip(ty,tx)]
wallp=Polygon(C['wall']);
trout=[t_ for t_ in tr]
print('trees',len(tr))
# --- vehicles from survey
vm=(h>1.0)&(h<4.8)&~(cv2.dilate(B.astype('u1'),K(1))>0)&~(cv2.dilate(tree.astype('u1'),K(1))>0)&pave;vm=op(cl(vm,1),1)
cs,_=cv2.findContours(vm.astype('u1'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);veh=[]
for k in cs:
    (cx,cy),(a,b),an=cv2.minAreaRect(k);a=(a+1)*RES;b=(b+1)*RES
    if a<b:a,b=b,a;an+=90
    if 3<a<23 and 1.4<b<3.6 and cv2.contourArea(k)*.25>.5*(a-.5)*(b-.5):
        x,y=(cx+.5)*RES-HX,(cy+.5)*RES-HY;hh=float(np.percentile(h[max(0,int(cy)-2):int(cy)+3,max(0,int(cx)-2):int(cx)+3],70))
        if min(np.hypot(*(C['mid']-[x,y]).T))>7:veh.append((x,y,a,b,np.radians(an),hh))
print('vehicles',len(veh))
# --- light poles inside the speedway
top=np.where(h>11,h,0);n,l,s,ce=cv2.connectedComponentsWithStats(((h>10)&~B).astype('u1'));pol=[]
for i in range(1,n):
    if s[i,4]<=40:
        x,y=ce[i]*RES-[HX,HY]
        if wallp.buffer(12).contains(Point(x,y)) :pol.append((x,y))
m=[]
for p in pol:
    if all(np.hypot(p[0]-q[0],p[1]-q[1])>8 for q in m):m.append(p)
pol=m;print('poles',len(pol))
# --- barriers
wl=[]
for q,g in inf:
    if q['class'] in('wall','fence','barrier','retaining_wall') and g.geom_type=='LineString':
        a=np.array(g.simplify(.2).coords)
        if (abs(a[:,0])<1100).any() and (abs(a[:,1])<850).any() and g.length<3500:
            gg=LineString(a).difference(shapely.box(-147,398,257,412))
            for z in getattr(gg,'geoms',[gg]):
                if z.length>2: wl.append((q['class'],np.array(z.coords)))
print('barriers',Counter(k for k,_ in wl))
# --- drivability mask 1 m: 0 solid 1 pavement 2 grass
wallin=rast([wallp]);M=np.where(pave,1,2).astype('u1');M[B|water]=0
for k,a in wl:
    if k!='fence' :
        L=LineString(a)
        if L.buffer(2).intersects(LineString(C['R'])) or L.buffer(1.2).intersects(LineString(C['mid'])): print('wall touches course, skipped',a[0]);continue
        M[rast([L.buffer(.6)])]=0
pitwall=rast([Polygon([(-144,399),(256,399),(256,405.4),(-144,405.4)])]);M[pitwall]=0
M[~wallin]=0
# guarantee clear track
clear=rast([LineString(C['mid'][i:i+60]).buffer(3.5) for i in range(0,3990,58)]+[LineString(C['R'][i:i+60]).buffer(3.5) for i in range(0,len(C['R'])-1,58)])
print('course px not paved',(M[clear]!=1).sum(),clear.sum());M[clear]=1
M1=M.reshape(H_//2,2,W_//2,2).transpose(0,2,1,3).reshape(H_//2,W_//2,4);S=np.sort(M1,-1);m1=S[...,1]
Image.fromarray((m1*100).astype('u1')).save('mask.png',optimize=True);print('mask',os.path.getsize('mask.png'))
import pickle;pickle.dump(dict(pave=pv,water=wa,bld=bl,trees=trout,veh=veh,poles=pol,walls=wl),open('scene.pkl','wb'))
# stand cross-section
q=np.load('un.npz');cc,nn=q['c'],q['n']
for i in (150,250,350,450,600,750,900,1000,1050):
    o=np.arange(0,75,3.);p=C['wall'][i]-C['n'][i]*o[:,None];print(i,np.round(h[((p[:,1]+HY)*2).astype(int),((p[:,0]+HX)*2).astype(int)]).astype(int))
