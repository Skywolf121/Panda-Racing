import numpy as np,json,pickle,shapely
from classify import *
from shapely.geometry import Polygon,LineString,Point
s=pickle.load(open('scene.pkl','rb'));C=np.load('course.npz');wallp=Polygon(C['wall']).buffer(15)
rng=np.random.default_rng(7)
def enc(p):
    q=np.round(np.asarray(p)*10).astype(int);d=np.diff(q,axis=0);k=np.r_[True,(d!=0).any(1)];q=q[k]
    return q[:1].ravel().tolist()+np.diff(q,axis=0).ravel().tolist()
pave=[]
for p in s['pave']:
    g=Polygon(p);inside=wallp.intersects(Point(p[0]))
    if not inside and g.area<25:continue
    if inside and g.area<10:continue
    q=np.array(LineString(p).simplify(.16 if inside else .35).coords)
    if len(q)>3:pave.append(enc(q))
print('pave',len(pave),sum(map(len,pave))//2)
from PIL import Image
# recompute pave / grass arrays from mask-like rasterisation
P=np.zeros((H_,W_),'u1')
for p in s['pave']:
    m=np.zeros_like(P);cv2.fillPoly(m,[np.round(px(p[:,0],p[:,1])*16).astype(int)],1,shift=4);P^=m
B=np.load('cls.npz')['B'];W=np.load('cls.npz')['water'];T=np.load('cls.npz')['tree']
busy=cv2.dilate((B|W|T).astype('u1'),K(3))>0
crs=rast([LineString(C[k][i:i+60]).buffer(11) for k in('mid','R') for i in range(0,len(C[k])-1,58)]);busy|=crs
for k,a in s['walls']:busy|=rast([LineString(a).buffer(1.5)])
barr=shapely.union_all([LineString(a) for k,a in s['walls']]);pitb=shapely.box(-150,395,260,426)
veh=[(x,y,a,b,t_,0) for x,y,a,b,t_,h in s['veh'] if barr.distance(Point(x,y))>2.6 and not pitb.contains(Point(x,y))]
bz=busy.copy().astype('u1')
def box(x,y,l,w,t_):
    c,s_=np.cos(t_),np.sin(t_);return np.array([[x+c*u-s_*v,y+s_*u+c*v] for u,v in((l/2,w/2),(l/2,-w/2),(-l/2,-w/2),(-l/2,w/2))])
def stamp(x,y,l,w,t_,surf,force=False):
    b=box(x,y,l+.6,w+.5,t_);q=px(b[:,0],b[:,1]);lo=np.floor(q.min(0)).astype(int)-1;hi=np.ceil(q.max(0)).astype(int)+2
    if (lo<0).any() or hi[0]>=W_ or hi[1]>=H_:return False
    m=np.zeros((hi[1]-lo[1],hi[0]-lo[0]),'u1');cv2.fillPoly(m,[np.round((q-lo)*16).astype(int)],1,shift=4);m=m>0
    sl=(slice(lo[1],hi[1]),slice(lo[0],hi[0]))
    if not force:
        if bz[sl][m].any():return False
        if surf is not None and (P[sl][m]!=surf).mean()>.04:return False
    bz[sl][m]=1;return True
for v in veh:stamp(*v[:5],None,True)
def fill(poly,ang,l,w,pl,pw,surf,typ,dens=.9,cap=9999,aisle=0):
    """rows of vehicles; ang=vehicle axis, rows run across it"""
    g=Polygon(poly);a=np.radians(ang);u=np.array([np.cos(a),np.sin(a)]);v=np.array([-u[1],u[0]])
    q=np.array(poly,float);cu=q@u;cv_=q@v;n=0
    ru=cu.min()+pl/2;i=0
    while ru<cu.max():
        for rv in np.arange(cv_.min()+pw/2,cv_.max(),pw):
            x,y=ru*u+rv*v
            if rng.random()<dens and g.contains(Point(x,y)):
                L=l*rng.uniform(.88,1.05)
                if stamp(x,y,L,w,a,surf):veh.append((x,y,L,w,a,typ));n+=1
        i+=1;ru+=pl+(aisle if i%2==0 else 0)
        if n>=cap:break
    print(typ,poly[0],n);return n
nearov=rast([LineString(C['mid'][i:i+60]).buffer(64) for i in range(0,len(C['mid'])-1,58)])
keep=bz.copy()
# race-weekend dressing (not from the survey): campers, haulers, fan cars
fill([(-480,-60),(490,-60),(490,-18),(-480,-18)],90,10.5,2.7,13,4.4,1,1,.93)
bz|=nearov.astype('u1')
fill([(-740,-240),(-485,-260),(-455,240),(-600,240),(-740,60)],28,9.5,2.7,13,6.2,0,1,.62)
fill([(560,-250),(700,-210),(790,-60),(780,120),(600,170),(690,-20),(640,-120),(560,-100)],60,9.5,2.7,12,4.8,0,1,.8)
bz&=~(nearov&(keep==0)).astype('u1')
fill([(-285,75),(-115,75),(-115,215),(-285,215)],0,10,2.7,12.5,4.4,0,1,.85)
fill([(-60,228),(190,228),(190,268),(-60,268)],65,21,2.6,24,4.4,1,2,.96)
fill([(-60,302),(190,302),(190,338),(-60,338)],65,21,2.6,24,4.4,1,2,.96)
fill([(-420,232),(-170,232),(-170,262),(-420,262)],65,21,2.6,24,4.6,1,2,.9)
fill([(-60,-600),(420,-440),(420,-400),(-60,-400)],0,4.7,1.9,5.6,2.9,1,3,.62,1100,6)
fill([(20,-10),(230,-10),(230,45),(20,45)],90,4.7,1.9,5.6,2.9,1,3,.6,400,6)
fill([(-420,75),(-310,75),(-310,215),(-420,215)],0,4.7,1.9,5.6,2.9,1,3,.6,400,6)
V=[]
for x,y,a,b,t_,ty in veh:
    if ty==0:ty=3 if a<6.4 else 1 if a<14 else 2
    V+= [round(x*10),round(y*10),round(a*10),round(b*10),round(np.degrees(t_))%360,ty]
r=lambda a,d=2:np.round(a,d).tolist()
mid,n,wd,bank=C['mid'],C['n'],C['wd'],C['bank']
i0=611;N=1341
def resamp(p,vals,N,i0):
    p=np.roll(p,-i0,0);vals=[np.roll(v,-i0) for v in vals];q=np.r_[p,p[:1]];ss=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];u=np.linspace(0,ss[-1],N,endpoint=False)
    return np.c_[np.interp(u,ss,q[:,0]),np.interp(u,ss,q[:,1])],[np.interp(u,ss,np.r_[v,v[0]]) for v in vals],ss[-1]
o,(ow,ob),ol=resamp(mid,[wd,bank],N,i0)
R=C['R'];ri=int(np.hypot(*(R-mid[i0]).T).argmin());rn=1910
rr,(rw,rb,rt),rl=resamp(R,[C['rw'],np.clip(C['rb'],0,32),(C['rt'].astype(int)%3>0)|(C['rt']==3)],rn,ri)
print('oval',ol,'road',rl,'S/F',o[0],rr[0])
# grandstand extent along the wall
h=np.load('cls.npz')['h'];w0,n0=C['wall'],C['n']
def hh(i,d):p=w0[i%len(w0)]-n0[i%len(w0)]*d;return h[int((p[1]+HY)*2),int((p[0]+HX)*2)]
lo=[i for i in range(0,1300) if np.median([hh(i+k,27) for k in(-2,-1,0,1,2)])>5];up=[i for i in range(0,1300) if np.median([hh(i+k,57) for k in(-2,-1,0,1,2)])>24]
print('stand',lo[0],lo[-1],up[0],up[-1]);
stand=[ [round(float(v),2) for v in (*w0[i],*(-n0[i]))] for i in range(up[0],up[-1]+1,6)]
d=dict(hx=HX,hy=HY,pave=pave,water=[enc(p) for p in s['water']],bld=[[round(b,1),round(a)]+enc(p) for p,b,a in s['bld']],
 trees=[v for x,y,r_,hh_ in s['trees'] for v in(round(x*10),round(y*10),round(r_*10),round(hh_))],veh=V,poles=[v for p in s['poles'] for v in(round(p[0]*10),round(p[1]*10))],
 walls=[[1 if k!='fence' else 0]+enc(a) for k,a in s['walls']],stand=stand,
 oval=[[*np.round(o[i],2).tolist(),round(ow[i],2),round(ob[i],1)] for i in range(N)],road=[[*np.round(rr[i],2).tolist(),round(rw[i],2),round(rb[i],1),int(rt[i]>.5)] for i in range(rn)])
js=json.dumps(d,separators=(',',':'));open('scene.json','w').write(js);print('json',len(js),'veh',len(V)//6)
