"""Hand-laid vector Daytona. Every shape is a smooth curve through measured points (metres); no image is used."""
import numpy as np,json,shapely,re
from scipy.ndimage import gaussian_filter1d as gf
from scipy.interpolate import splprep,splev
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union as UU
from shapely import affinity
C=np.load('course.npz');rng=np.random.default_rng(7);HX,HY=1050,800
def curve(p,closed=False,step=1.0):
    """centripetal Catmull-Rom through points"""
    p=np.array(p,float)
    if len(p)<3 and not closed:return p
    q=np.vstack([p[-1:],p,p[:2]]) if closed else np.vstack([2*p[0]-p[1],p,2*p[-1]-p[-2]])
    out=[]
    for i in range(len(q)-3):
        a,b,c,d=q[i:i+4];t0=0;t1=t0+np.hypot(*(b-a))**.5;t2=t1+np.hypot(*(c-b))**.5;t3=t2+np.hypot(*(d-c))**.5
        t=np.linspace(t1,t2,max(2,int(np.hypot(*(c-b))/step)+1),endpoint=False)[:,None]
        A1=(t1-t)/(t1-t0)*a+(t-t0)/(t1-t0)*b;A2=(t2-t)/(t2-t1)*b+(t-t1)/(t2-t1)*c;A3=(t3-t)/(t3-t2)*c+(t-t2)/(t3-t2)*d
        B1=(t2-t)/(t2-t0)*A1+(t-t0)/(t2-t0)*A2;B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3
        out.append((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2)
    out=np.vstack(out)
    if not closed:
        out=np.vstack([out,p[-1:]]);k=gf(out,4,axis=0,mode='nearest');k[0],k[-1]=p[0],p[-1];return k
    return gf(out,4,axis=0,mode='wrap')
road=lambda p,w,**k:LineString(curve(p,**k)).buffer(w/2,quad_segs=12,cap_style='flat')
loop=lambda p,w:Polygon(curve(p,True)).exterior.buffer(w/2,quad_segs=12)
rnd=lambda g,r:g.buffer(-r,quad_segs=12).buffer(r,quad_segs=12)            # round outside corners
fil=lambda g,r:g.buffer(r,quad_segs=16).buffer(-r,quad_segs=16)            # fillet inside corners (road junctions)
def rect(x,y,l,w,a=0):return affinity.rotate(box(x-l/2,y-w/2,x+l/2,y+w/2),a,origin=(x,y))
def ribbon(p,w,off=0):
    d=np.gradient(p,axis=0);d/=np.hypot(*d.T)[:,None];n=np.c_[-d[:,1],d[:,0]];w=np.asarray(w)[:,None]/2
    return p+n*w,p-n*w
# ---------- raced lines, smoothed
mid=gf(C['mid'],9,axis=0,mode='wrap');wd=gf(C['wd'],35,mode='wrap');bank=gf(C['bank'],12,mode='wrap')
d=np.roll(mid,-2,0)-np.roll(mid,2,0);d/=np.hypot(*d.T)[:,None];nin=np.c_[-d[:,1],d[:,0]]
if np.mean((nin*C['n']).sum(1))<0:nin=-nin
wall=mid-nin*wd[:,None]/2;yel=mid+nin*wd[:,None]/2
x,y=mid.T
ap=np.where(y>430,3.6,8.3);ap=np.where((y<-292)&(x>-560)&(x<480),5.2,ap);ap=gf(ap.astype(float),45,mode='wrap')
apr=yel+nin*ap[:,None]
Pw,Py,Pa=[Polygon(a).buffer(0) for a in(wall,yel,apr)]
band=Pw.difference(Py);apron=Py.difference(Pa)
rt=C['rt'];R=C['R'].copy();Rs=gf(R,5,axis=0,mode='wrap');rw=gf(C['rw'],25,mode='wrap')
R14=gf(R,16,axis=0,mode='wrap');t_=np.gradient(R14,axis=0);t_/=np.hypot(*t_.T)[:,None];cu=np.hypot(*np.gradient(t_,axis=0).T)
q_=gf(np.clip((1/45-cu)/(1/45-1/110),0,1),14,mode='wrap')[:,None];Rs=Rs*(1-q_)+R14*q_        # straighten traced wobble where the road is not a tight corner
# on the oval, use the oval's own smooth line; blend elsewhere
w_=gf((rt==0).astype(float),12,mode='wrap')[:,None]
from scipy.spatial import cKDTree
near=mid[cKDTree(mid).query(R)[1]];Rs=Rs*(1-w_)+gf(near,5,axis=0,mode='wrap')*w_
def seg(a,b,grow=0):
    ids=np.arange(a-grow,b+grow);l,r=ribbon(Rs[ids],np.maximum(rw[ids],10.6)+1.2);return Polygon(np.vstack([l,r[::-1]])).buffer(0)
infld=seg(1905,3965);bus=seg(5440,5715)
# ---------- race asphalt beside the road course
T=[infld,bus,
 road([(-246,-279),(-268,-268),(-300,-250.5),(-350,-248),(-400,-247),(-432,-250),(-456,-260),(-469,-255),(-471,-236)],10),          # old bus stop leg
 road([(438,-272),(476,-242),(511,-225),(534,-202),(540,-175),(528,-140),(513,-109),(509,-78),(515,-48),(531,-22),(545,0)],11), # T1 cut-through
 road([(543,-6),(560,-14),(588,-28),(618,-42),(641,-37),(654,-13),(647,21),(628,58)],10),                                  # inner horseshoe
 road([(400,106),(418,116),(428,138),(440,178),(452,194),(476,197),(499,188)],10.5),                                     # infield link
 road([(120,107.5),(60,108),(18,120),(-2,150),(16,184),(60,195),(120,196.5)],10.5),
 # west infield club course
 road([(-503,-204),(-561,-157),(-599,-125),(-620,-103)],6.5),road([(-628,-104),(-592,-91),(-561,-67),(-538,-36),(-511,6),(-494,32)],7.5),
 road([(-649,-10),(-641,-20),(-626,-27),(-599,-33),(-576,-32),(-561,-17),(-549,-1),(-537,1),(-529,-12),(-531,-30)],7),
 road([(-692,46),(-676,41),(-665,30),(-653,31),(-642,45),(-634,54)],7),
 road([(-672,104),(-665,87),(-634,54),(-607,30),(-584,25),(-568,38),(-568,54),(-580,67)],7)]
track=fil(rnd(fil(UU(T),4),3),4)
# ---------- paved run-off and pit road (medium asphalt)
inner=Pa
bk=Polygon([(-86,-315),(-86,-239),(104,-239),(110,-244),(376,-244),(384,-258),(441,-268),(536,-294),(550,-315)])
t4=Polygon([(-626,222),(-597,268),(-588,300),(-560,330),(-150,480),(-150,406),(-176,405),(-350,341),(-436,311),(-446,291),(-505,267),(-566,243)])
t1=Polygon([(790,147),(717,147),(700,158),(640,187),(560,224),(503,246),(480,243),(474,262),(490,290),(520,330),(640,310),(800,200)])
pit=Polygon([(-215,396),(262,396),(300,388),(350,378),(420,352),(470,330),(520,350),(300,440),(230,470),(-190,470),(-260,420)])
run=UU([bk,t4,t1,pit]).intersection(Py)
lens=rnd(box(-180,425.4,215,500).intersection(Pa),11)   # tri-oval grass
sliver=rnd(Polygon([(500,268),(486,262),(484,247),(503,243),(545,229),(548,238),(520,252)]),3)
t4g=None
run=UU([rnd(run,2),apron,box(-215,425,262,500).intersection(Pa)])
exitg=rnd(Polygon([(322,392),(345,384),(372,362),(388,337),(393,336),(393,345),(378,368),(352,386)]),1.5)
run=run.difference(lens)
# ---------- infield roads (light asphalt)
ent=[(-657,183),(-600,125),(-561,83),(-520,52),(-492,31),(-470,11),(-440,6),(-380,6)]
A=[road(ent,10),LineString([(-385,6),(455,6)]).buffer(4.6,cap_style='flat'),
 road([(452,6),(470,3),(488,-12),(511,-40),(522,-58),(561,-94),(595,-121),(622,-135),(649,-136),(680,-120),(711,-86),(730,-44),(733,-2),(718,37),(688,72),(661,96),(649,118),(647,150),(647,186)],8.5),
 road([(-520,-199),(-561,-191),(-599,-185),(-626,-178),(-641,-163),(-647,-140),(-665,-113),(-684,-78),(-695,-40),(-698,6),(-693,45),(-683,83),(-672,114),(-657,130),(-641,126),(-615,98),(-592,75),(-580,64)],7),
 road([(-622,-98),(-645,-84),(-657,-66),(-661,-48),(-653,-21),(-638,6),(-607,37),(-580,64),(-561,81)],7),
 road([(-667,-118),(-645,-110),(-618,-102)],6),road([(-692,-49),(-678,-48),(-671,-42),(-659,-43)],5),
 road([(-549,100),(-500,143),(-434,202)],7),*[road(p,6) for p in([(-580,128),(-515,163),(-446,200)],[(-603,157),(-530,196),(-455,231)],[(-640,177),(-560,216),(-466,263)])],
 road([(-657,183),(-647,196),(-615,212),(-561,241),(-503,264),(-474,271),(-456,258),(-445,229),(-432,206),(-405,222),(-370,227),(-300,228),(-200,228)],7),
 box(-205,223.5,180,232.5),road([(178,228),(205,226),(212,240),(212,262)],7),
 road([(-472,8),(-472,-60),(-471,-125)],10),
 road([(-490,-222),(-460,-226),(-400,-228),(0,-229),(380,-227),(430,-224),(480,-214),(505,-200)],5),
 road([(-480,-226),(-525,-233),(-600,-221),(-660,-180),(-702,-110),(-718,-20),(-714,60),(-692,130),(-662,180)],4.5),
 road([(520,-245),(560,-228),(612,-203),(680,-155),(730,-92),(760,-20),(760,50),(735,115),(700,146)],4.5),
 road([(545,-215),(584,-203),(649,-181),(688,-155),(715,-117),(734,-78),(743,-32),(745,6),(738,45),(718,83),(699,121),(668,152)],5),
 road([(540,-212),(565,-200),(595,-171),(616,-136)],6),road([(545,-190),(572,-158),(594,-122)],6),
 road([(645,104),(595,160),(553,198),(511,217),(486,221)],6),road([(630,62),(638,82),(646,104)],6),
 road([(240,197),(300,200),(350,200),(405,193),(440,183),(490,168),(540,150)],8),
 road([(152,206),(200,211),(240,228),(300,243),(350,259),(382,284),(396,312),(392,338),(376,362),(352,384)],4.5),
 road([(748,-178),(745,-150),(741,-118)],4),road([(-778,-66),(-745,-78),(-712,-89)],4),
 LineString([(-93,4),(-93,226)]).buffer(5,cap_style='flat'),LineString([(355,4),(355,103)]).buffer(4,cap_style='flat'),
 LineString([(-460,60),(-103,64)]).buffer(4),LineString([(-405,64),(-409,222)]).buffer(4),LineString([(-306,30),(-312,226)]).buffer(4),
 LineString([(-262,86),(-108,86)]).buffer(3),*[LineString([(q,86),(q-2,225)]).buffer(2.8) for q in(-256,-213,-170,-127)],
 road([(106,60),(109,78),(100,92),(78,104)],7),road([(176,60),(196,80),(222,104)],7),
 *[LineString([(q,-16),(q,3)]).buffer(3.6,cap_style='flat') for q in(-290,-102,-66,88,274)],
 # lots
 box(-466,-52,-104,-18),box(-64,-52,486,-18),Polygon([(-476,20),(-455,8),(-306,8),(-306,66),(-430,66),(-466,50)]),
 rnd(box(-399,68,-318,222),5)]
dark=UU([rnd(Polygon([(-300,13),(-262,22),(-180,19),(-103,16),(-103,68),(-284,62),(-300,56)]),2),rnd(box(-83,14,229,62),4),box(-83,52.5,348,62),rnd(box(215,52.5,359,62),4)])
garage=rnd(Polygon([(-446,300),(-452,270),(-432,238),(-400,232),(-300,235),(209,235),(262,252),(320,264),(360,287),(384,314),(374,344),(345,366),(262,396),(-150,396),(-176,404),(-350,340)]),4)
t1lot=rnd(Polygon([(352,238),(400,234),(440,206),(480,200),(490,214),(470,245),(486,262),(492,290),(530,316),(570,316),(420,392),(388,392),(402,340),(408,300)]),3)
t3lot=rnd(Polygon([(-520,-197),(-487,-229),(-462,-226),(-464,-128),(-476,-128),(-502,-178)]),4)
infieldA=UU(A+[garage,t1lot.intersection(Pa),t3lot])
isl=UU([rnd(g,3) for g in(box(211,257,235,288),box(211,296,235,334),box(188,345,235,356),box(250,338,340,350))]+
  [Polygon(curve(p,True)) for p in([(-87,328),(-72,342),(-70,350),(-80,346)],[(-45,372),(-28,369),(-12,378),(-30,383),(-46,380)],[(-60,350),(-44,358),(-50,361)])])
# ---------- outside the wall
ring=LineString(np.roll(mid-nin*(wd[:,None]/2+19),0,0))
Pr=Polygon(mid-nin*(wd[:,None]/2+25)).buffer(0).difference(Polygon(mid-nin*(wd[:,None]/2+17)).buffer(0)).difference(box(-706,238,660,600)).difference(box(-235,-400,500,-300))
hwyN=curve([(-1090,60),(-980,-45),(-860,-160),(-740,-262),(-600,-362),(-450,-436),(-300,-505),(-160,-570),(-40,-622),(40,-640),(110,-632),(190,-588),(300,-515),(430,-430),(560,-372),(760,-310),(1090,-190)])
hwyS=curve([(-1090,190),(-900,315),(-700,425),(-480,570),(-300,672),(-150,722),(0,742),(180,742),(400,712),(650,655),(1090,540)])
hw=lambda c,w:LineString(c).buffer(w/2)
def standline(d,a,b):
    i=np.flatnonzero((x>a)&(x<b)&(y>250));i=i[np.argsort(x[i])];return mid[i]-nin[i]*(wd[i][:,None]/2+d)
backlot=rnd(Polygon([(-235,-326),(-235,-452),(-100,-458),(-100,-548),(20,-590),(70,-598),(150,-562),(330,-450),(430,-398),(500,-368),(500,-326)]),8)
sb=standline(78,-470,470)
plaza=rnd(Polygon(np.vstack([sb,[(500,455),(560,372),(640,352),(652,440),(655,612),(400,668),(180,700),(0,700),(-150,682),(-300,628),(-440,540),(-500,470)]])),10).difference(Polygon(np.vstack([standline(4,-520,520),[(480,455)],sb[::-1],[(-520,360)]])).buffer(0))
beds=UU([rnd(Polygon(curve(p,True)),2) for p in([(-290,592),(-190,628),(-60,650),(-60,668),(-190,650),(-300,612)],[(110,652),(230,640),(330,622),(330,640),(230,660),(110,670)],[(-420,498),(-330,555),(-340,566),(-430,512)])])
lane=[road([(q+58*k-(0),255+34*k),(q+58*k+105,400+20*k)],6) for q in(775,) for k in range(0)]
camp=UU([road([(675,284),(655,302),(646,325),(640,365)],8),road([(843,120),(862,190),(872,262)],8),road([(890,446),(872,520),(800,612)],8)]+[road([(a,b),(a-70,b+155)],6) for a,b in((872,262),(908,275),(944,288),(980,301),(1016,314))]+[road([(866,250),(1040,318)],6),road([(790,408),(960,474)],6)])
westlot=rnd(Polygon([(-880,130),(-850,96),(-795,190),(-742,262),(-770,330),(-860,280)]),6)
gate4=road([(-690,235),(-708,262),(-735,300),(-775,352),(-790,372)],16)
light=fil(UU([infieldA,camp,gate4,Pr]),4).union(UU([backlot,plaza.difference(beds),westlot]))
hwy=UU([hw(hwyN,23),hw(hwyS,30)])
pond=[Polygon(curve(p,True)) for p in([(716,292),(745,272),(772,280),(788,306),(770,328),(742,326),(722,312)],[(676,352),(700,342),(722,352),(740,378),(722,392),(690,386)],[(62,712),(100,690),(132,682),(142,700),(120,716),(80,722)][:0] or [(880,-30),(930,-10),(960,10),(920,20),(890,6)])]
lake=Polygon(curve([(-430,-206),(-448,-185),(-447,-120),(-443,-72),(-425,-62),(-300,-61),(-150,-63),(0,-61),(200,-60),(380,-62),(450,-64),(466,-80),(470,-140),(466,-190),(446,-206),(380,-213),(200,-218),(0,-219),(-200,-219),(-350,-213)],True))
geyser=Polygon(curve([(-247,150),(-240,148),(-222,149),(-219,154),(-233,162),(-246,156)],True))
lakes=[lake,geyser]+pond
# stack, removing what lies under a higher layer so edges never double up
solid_outer=Polygon(wall-nin*.0)
raced=UU([track,run])
inmask=Pa
track=track.intersection(Pa.buffer(3)).difference(UU([lens]));dark=dark.difference(track)
light=UU([light.intersection(Pa.buffer(-0.5)),light.difference(Pw.buffer(1))]).difference(UU([isl]).difference(track)).difference(UU(lakes))
L_=lambda g:[p for p in(g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>4]
def enc(p,tol=.012):
    q=np.array(LineString(p).simplify(tol).coords);q=np.round(q*100).astype(int);dq=np.diff(q,axis=0);return q[0].tolist()+dq.ravel().tolist()
def rings(g):return [enc(r.coords) for p in L_(g) for r in[p.exterior,*p.interiors] if abs(Polygon(r).area)>3]
# ---------- buildings: x,y,l,w,angle,height,style (0 metal ridge, 1 flat white, 2 dark glass, 3 garage)
B=[(-65+0,0,0,0,0,0,0)][:0]+[(-399,-502,35,13,66,5,1),(14,-415,17,10,3,3,1),(520,-368,17,14,28,4,1),(30,-373,37,12,0,3,1),(109,-370,26,10,0,3,1),(226,-369,20,9,0,3,1),(328,-369,26,10,0,3,1),
 (-573,-167,27,8,-36,4,0),(-621,-162,21,12,51,3,0),(-565,-129,19,10,-36,4,0),(547,-120,21,10,-38,3,0),(697,-121,15,14,-41,3,0),(-521,-100,44,17,-37,5,0),
 (-84,-26,17,34,0,5,1),(-438,-24,33,11,0,4,0),(250,25,15,17,0,3,1),(265,24,8,17,0,3,1),(-284,43,8,18,0,3,1),(-610,64,13,13,45,3,0),(-449,76,28,8,8,3,0),(-273,78,29,10,0,3,0),(-266,99,11,18,0,4,0),(-286,118,15,44,0,4,1),
 (678,117,14,13,37,3,0),(-325,161,11,26,8,3,0),(-292,204,20,28,0,4,1),(304,69,86,8,0,4,0),(476,18,16,8,-40,3,0),(714,22,14,8,-60,3,0),
 (-154,257,6,42,0,3,1),(-125,275,43,58,0,7,1),(-61,255,6,40,0,3,1),(-418,236,8,17,34,3,1),(-437,265,11,28,35,3,1),(-309,291,7,20,0,4,1),
 (-407,274,10,22,8,5,1),(-362,285,72,23,12,5,3),(-228,284,124,11,0,5,3),(12,287,118,24,0,5,3),(127,287,84,25,0,5,3),(187,287,8,24,0,5,1),(197,247,7,14,0,3,1),(197,276,7,34,0,3,1),(197,320,8,32,0,3,1),
 (-222,332,150,10,23.5,5,3),(-232,305,24,34,8,6,1),(-185,319,12,34,-17,4,1),(-163,320,12,34,-17,4,1),(-114,344,24,22,-18,5,1),(-93,366,24,9,0,20,2),(-103,382,27,6,0,3,1),
 (33,360,58,30,0,9,2),(-15,361,18,13,0,4,1),(99,364,38,12,0,7,1),(240,384,86,15,0,8,2),(172,352,13,13,0,3,1),(289,274,22,20,25,4,1),(-334,331,6,17,24,3,1),(-173,387,7,14,0,3,1),
 (731,414,9,18,0,5,1),(-193,569,66,10,0,5,1),(234,568,64,10,0,5,1),(30,640,70,22,0,6,2)]
bl=[]
for bx,by,l,w,a,h,st in B:
    g=rect(bx,by,l,w,a);bl.append((g,h,st))
ub=UU([g for g,_,_ in bl])
# ---------- barriers
def off(g,d=0):return g
off_yel=lambda d,a,b,lo:None
def oin(i0,i1,dd):return None
inn=lambda dist,f:[mid[i]+nin[i]*(wd[i]/2+dist) for i in range(0,len(mid),2) if f(*mid[i])]
def run_split(p):
    p=np.array(p);k=np.flatnonzero(np.hypot(*np.diff(p,axis=0).T)>8);return max(np.split(p,k+1),key=len)
def turnline(dist,x0,sgn,y0,y1):
    f=[i for i in range(len(mid)) if sgn*mid[i][0]>x0];f=np.array(f)
    k=np.flatnonzero(np.diff(f)>1)
    if len(k):f=np.r_[f[k[0]+1:],f[:k[0]+1]]
    p=mid[f]+nin[f]*(wd[f][:,None]/2+dist);p=p[(p[:,1]>y0)&(p[:,1]<y1)];return p[::2]
WL=[('g',[(-84,-238.4),(103,-238.4),(110,-243.4),(376,-243.4),(383,-257)]),('g',[(-470,-236),(-300,-238.5),(-84,-238.4)]),
 ('g',[(-505,267.2),(-446,291),(-436,311),(-350,341),(-176,405),(-150,405.4),(-146,405.4)]),('g',[(-566,243.4),(-505,267.2)]),
 ('g',curve([(258,396),(300,383),(344,366),(372,343),(385,317),(377,293),(355,275),(320,260),(262,246),(214,232)])),
 ('g',[(503,245),(560,223),(640,186),(700,157),(716,146.4)]),('g',turnline(72,560,-1,-215,226)),('g',turnline(70,520,1,-225,146)),
 ('t',curve([(411,280),(418,286),(432,289),(468,285)])),('t',curve([(-52,112),(-70,132),(-76,160),(-66,190),(-48,205)])),('t',curve([(642,-126),(672,-112),(694,-82),(708,-46),(711,0),(706,18)])),
 ('g',[(-60,82),(400,82),(430,74),(480,42),(520,8)]),('f',[(-476,-56),(-104,-56)]),('f',[(-64,-56),(488,-56)]),('f',[(-262,82),(-262,226),(-104,226),(-104,82),(-262,82)]),
 ('f',[(-318,68),(-324,222)]),('g',[(-50,212),(150,212)])]
# ---------- raster grid the car drives on, 1 m: 0 solid 1 pavement 2 grass
import cv2
def rast(gs,s=1,w=None):
    m=np.zeros((HY*2,HX*2),'u1')
    for g in L_(gs):
        cv2.fillPoly(m,[np.round((np.array(r.coords)+[HX,HY]-.5)*16).astype(int) for r in[g.exterior,*g.interiors]],1,shift=4)
    return m>0
G=np.full((HY*2,HX*2),2,'u1');paved=UU([light,dark,track,run,band,apron]);G[rast(paved)]=1
sol=[LineString(p).buffer(.75) for k,p in WL if k in 'gt']+[ub]+lakes
sol=[g for g in sol if g.area]
gates=UU([track.buffer(1.5),LineString([(647,120),(647,190)]).buffer(6),*[g.buffer(.3) for g in(A[0],A[2],A[13],A[10],A[21],A[28],A[29])]])
wl=UU([LineString(p).buffer(.75) for k,p in WL if k in 'gt']).difference(gates);sb_=UU([ub,*lakes]).difference(track.buffer(1))
G[rast(wl)|rast(sb_)]=0
G[~rast(Pw.buffer(.6))]=0
ln=UU([LineString(Rs[a:b]).buffer(5) for a,b in((0,len(Rs)),)]);z=rast(ln);print('where',[np.round(np.median(np.argwhere(z&(G==k))[:,::-1]-[HX,HY],0)).tolist() for k in(0,2)],np.unique(np.round((np.argwhere(z&(G==0))[:,::-1]-[HX,HY])/40)*40,axis=0,return_counts=True),np.unique(np.round((np.argwhere(z&(G==2))[:,::-1]-[HX,HY])/40)*40,axis=0,return_counts=True));print('raced line blocked cells',int((G[z]==0).sum()),'grass',int((G[z]==2).sum()));G[z]=1
G[rast(box(-201,405.9,262,425))]=1
f=G.ravel();e=np.r_[0,np.flatnonzero(np.diff(f))+1,len(f)];b36=lambda n:np.base_repr(n,36).lower()
rle=','.join(b36(int(n))+'xyz'[int(f[i])] for i,n in zip(e[:-1],np.diff(e)))
# drawn walls: same gates cut out
walls=[]
for k,p in WL:
    g=LineString(p).difference(gates) if k!='f' else LineString(p).difference(UU([light.buffer(0) if 0 else Point(9999,0).buffer(1)]))
    for q in(g.geoms if hasattr(g,'geoms') else [g]):
        if q.length>3:walls.append([{'f':0,'g':1,'t':2}[k]]+enc(q.coords))
# ---------- parked vehicles, in tidy rows
veh=[];occ=[]
hard=UU([ub.buffer(1.2),track.buffer(4),run.buffer(3),*lakes,isl.buffer(.5),beds.buffer(1),UU([LineString(p).buffer(1.5) for _,p in WL])])
shapely.prepare(hard)
def rowfill(poly,ang,l,w,pitch,rows,typ,dens,skip=None):
    g=poly;a=np.radians(ang);u=np.array([np.cos(a),np.sin(a)]);v=np.array([-u[1],u[0]]);shapely.prepare(g)
    q=np.array(poly.envelope.exterior.coords);c0=np.array(poly.centroid.coords[0]);R0=max(np.hypot(*(q-c0).T));n=0
    r=-R0 if len(rows)>1 else 0;k=0
    while r<R0:
        for t in np.arange(-R0,R0,pitch):
            p=c0+u*r+v*t;b=rect(*p,l,w,ang)
            if g.contains(b) and not hard.intersects(b) and rng.random()<dens:veh.append((*p,l*(1 if typ!=3 else rng.uniform(.92,1.03)),w,(ang+(180 if typ==3 and k%2 else 0))%360,typ));n+=1
        r+=rows[k%len(rows)] if len(rows)>1 else 1e9;k+=1
    print('veh',typ,n)
for q in np.arange(-459.5,484,5):
    for yy in(-45.2,-24.3):
        b=rect(q+2.5-.1,yy,10.8,2.7,107)
        if not hard.intersects(b) and b.within(light) and rng.random()<.82:veh.append((q+2.4,yy,10.8,2.7,107,1))
for q0,q1 in((( -590,122),(-440,196)),((-612,150),(-448,224)),((-644,170),(-462,250))):
    for s in(-1,1):
        v=np.array(q1)-q0;v=v/np.hypot(*v);nn=np.array([-v[1],v[0]]);o=nn*s*8.8;L=LineString([np.array(q0)+o+v*8,np.array(q1)+o-v*8]);rowfill(L.buffer(6.2,cap_style='flat').difference(UU(A).buffer(.3)),np.degrees(np.arctan2(v[1],v[0]))+90,10,2.7,4.6,[99],1,.8)
RA=UU(A).buffer(.4)
vt=[]
for pth in([(584,-203),(649,-181),(688,-155),(715,-117),(734,-78),(743,-32),(745,6),(738,45),(718,83),(699,121),(668,152)],[(645,104),(595,160),(553,198),(511,217)]):
    c=curve(pth);dd=np.gradient(c,axis=0);dd/=np.hypot(*dd.T)[:,None]
    for i in range(10,len(c)-6,5):
        for s_ in(-1,1):
            nn=np.array([-dd[i][1],dd[i][0]])*s_;p=c[i]+nn*9.2;a=np.degrees(np.arctan2(*nn[::-1]))%360;b=rect(*p,10,2.7,a)
            if rng.random()<.86 and not hard.intersects(b) and not RA.intersects(b) and all((p[0]-q[0])**2+(p[1]-q[1])**2>20 for q in vt):vt.append(p);veh.append((*p,10,2.7,a,1))
for q in(-256,-213,-170,-127):
    for s in(-1,1):
        for yy in np.arange(98,220,8.2):
            p=(q-1+s*13.5,yy);b=rect(*p,11,2.8,-s*28)
            if -263<p[0]<-106 and not hard.intersects(b) and not RA.intersects(b):veh.append((*p,11,2.8,(-s*28)%360,1))
rowfill(box(-60,238,196,271),90,21,2.6,4.6,[99],2,.93);rowfill(box(-60,303,196,338),90,21,2.6,4.6,[99],2,.93)
rowfill(box(-395,238,-168,262),90,20,2.6,4.6,[99],2,.9)
rowfill(box(-76,15,222,52),90,4.8,1.9,2.9,[5.2,11.5],3,.66);rowfill(box(-396,72,-322,218),0,4.8,1.9,2.9,[5.2,11.5],3,.7)
rowfill(backlot.buffer(-5).difference(box(-300,-385,600,-300)),0,4.8,1.9,2.9,[5.2,11.8],3,.72)
rowfill(Polygon([(400,560),(640,508),(646,600),(410,655)]),-12,4.8,1.9,2.9,[5.2,11.8],3,.8)
rowfill(Polygon([(300,560),(385,545),(395,650),(260,672),(255,610)]),-12,4.8,1.9,2.9,[5.2,11.8],3,.75)
rowfill(westlot.buffer(-5),32,4.8,1.9,2.9,[5.2,11.8],3,.6)
# campground outside turn 1: campers along the lanes
for a,b in((872,262),(908,275),(944,288),(980,301),(1016,314)):
    v=np.array([-70,155.]);v/=np.hypot(*v);nn=np.array([-v[1],v[0]])
    for t in np.arange(16,160,5.4):
        for s in(-1,1):
            p=np.array([a,b])+v*t+nn*s*9.4;g=rect(*p,10,2.7,np.degrees(np.arctan2(nn[1],nn[0])))
            if not hard.intersects(g) and not camp.intersects(g) and rng.random()<.8 and p[0]<1040:veh.append((*p,10,2.7,np.degrees(np.arctan2(nn[1],nn[0]))%360,1))
V=[]
for vx,vy,l,w,a,t in veh:V+=[round(vx*10),round(vy*10),round(l*10),round(w*10),round(a)%360,t]
# ---------- stall lines: x0,y0,x1,y1 (m*10)
st=[]
for q in np.arange(-462,486,5):
    for y0,y1,in((-52,-38.5),(-30.5,-18)):
        if box(q-4,y0,q+4,y1).within(light.buffer(.5)) and not ub.intersects(box(q-3,y0,q+3,y1)):st.append((q+1.7+2.4,y0,q-1.7+2.4,y1))
def stalls(poly,ang,pitch,rows,depth):
    a=np.radians(ang);u=np.array([np.cos(a),np.sin(a)]);v=np.array([-u[1],u[0]]);c0=np.array(poly.centroid.coords[0]);q=np.array(poly.envelope.exterior.coords);R0=max(np.hypot(*(q-c0).T));r=-R0 if len(rows)>1 else 0;k=0
    while r<R0:
        for t in np.arange(-R0,R0,pitch):
            p=c0+u*(r-depth/2)+v*(t+pitch/2);e=c0+u*(r+depth/2)+v*(t+pitch/2);
            if poly.contains(LineString([p,e])) and not hard.intersects(LineString([p,e])):st.append((*p,*e))
        r+=rows[k%len(rows)] if len(rows)>1 else 1e9;k+=1
stalls(box(-76,15,222,52),90,2.9,[5.2,11.5],5.2);stalls(box(-396,72,-322,218),0,2.9,[5.2,11.5],5.2)
stalls(backlot.buffer(-5).difference(box(-300,-385,600,-300)),0,2.9,[5.2,11.8],5.2)
stalls(Polygon([(400,560),(640,508),(646,600),(410,655)]),-12,2.9,[5.2,11.8],5.2);stalls(Polygon([(300,560),(385,545),(395,650),(260,672),(255,610)]),-12,2.9,[5.2,11.8],5.2);stalls(westlot.buffer(-5),32,2.9,[5.2,11.8],5.2)
stalls(box(-60,236,196,273),90,4.6,[99],22);stalls(box(-60,301,196,340),90,4.6,[99],22);stalls(box(-395,236,-168,264),90,4.6,[99],21)
# ---------- trees and palms
tr=[];bad=UU([Polygon(np.vstack([standline(2,-520,520),standline(80,-520,520)[::-1]])).buffer(3),light.buffer(6),dark,track.buffer(16),Pw.buffer(16).difference(Pa.buffer(-60)),hwy.buffer(3),ub.buffer(4),*[l.buffer(2) for l in lakes]]);shapely.prepare(bad)
vp=shapely.STRtree([Point(v[0],v[1]) for v in veh]);
def tree(tx,ty,r,h,chk=True):
    p=Point(tx,ty)
    if abs(tx)>1048 or abs(ty)>798 or (chk and (bad.intersects(p) or len(vp.query(p.buffer(9))))):return
    tr.extend([round(tx*10),round(ty*10),round(r*10),round(h)])
for c,o in((hwyN,(-19,19)),(hwyS,(-24,24))):
    dd=np.gradient(c,axis=0);dd/=np.hypot(*dd.T)[:,None]
    for i in range(0,len(c),19):
        for s in o:tree(c[i][0]-dd[i][1]*s,c[i][1]+dd[i][0]*s,2.3,9)
for i in range(0,len(ent)-1):pass
e_=curve(ent);dd=np.gradient(e_,axis=0);dd/=np.hypot(*dd.T)[:,None]
for i in range(8,int(np.argmax(e_[:,0]>-476)),15):
    for s in(-9.5,9.5):
        q=e_[i]+np.array([-dd[i][1],dd[i][0]])*s
        if not track.buffer(5).intersects(Point(q)):tr.extend([round(q[0]*10),round(q[1]*10),22,9])
outN=Polygon(np.vstack([hwyN,[(1090,-900),(-1090,-900)]])).buffer(-24);outS=Polygon(np.vstack([hwyS,[(1090,900),(-1090,900)]])).buffer(-28)
P_=[]
for k in range(9000):
    q=(rng.uniform(-1048,1048),rng.uniform(-798,798));p=Point(q);far=outN.contains(p) or outS.contains(p)
    dens=.30 if far else .035
    if Pw.contains(p) or rng.random()>dens:continue
    if any((q[0]-a)**2+(q[1]-b)**2<70 for a,b in P_[-400:]):continue
    P_.append(q);tree(*q,rng.uniform(3.2,6),10)
for q in[(-430,-59),(-380,-58.4),(-330,-58.6),(-260,-58.8),(-160,-59),(-20,-58.4),(110,-58),(200,-58),(320,-58),(420,-59),(492,-90),(492,-150)]:tr.extend([int(q[0]*10),int(q[1]*10),20,8])
# plaza palm rows
for i in range(0,len(sb),24):
    q=sb[i]+(0,22);tr.extend([round(q[0]*10),round(q[1]*10),22,9]) if not ub.buffer(3).contains(Point(q)) else 0
# ---------- outputs
def resamp(p,vals,N,i0):
    p=np.roll(p,-i0,0);vals=[np.roll(v,-i0) for v in vals];q=np.r_[p,p[:1]];ss=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];u=np.linspace(0,ss[-1],N,endpoint=False)
    return np.c_[np.interp(u,ss,q[:,0]),np.interp(u,ss,q[:,1])],[np.interp(u,ss,np.r_[v,v[0]]) for v in vals],ss[-1]
i0=int(np.hypot(*(mid-C['mid'][611]).T).argmin());N=1341
o,(ow,ob),ol=resamp(mid,[wd,bank],N,i0);ri=int(np.hypot(*(Rs-mid[i0]).T).argmin());rn=1910
rr,(rw2,rb,rtt),rl=resamp(Rs,[rw,np.clip(C['rb'],0,32),(rt.astype(int)%3>0)|(rt==3)],rn,ri)
print('oval',ol,'wall',LineString(np.r_[wall,wall[:1]]).length,'road',rl,'S/F',o[0],rr[0])
old=json.load(open('scene.json'))
sm=np.array(old['stand']);sm=gf(sm,2,axis=0,mode='nearest')
d=dict(hx=HX,hy=HY,light=rings(light),dark=rings(dark),run=rings(run.difference(track)),track=rings(track),hwy=rings(hwy),beds=rings(beds),water=[enc(p.exterior.coords) for p in lakes],
 hwyc=[enc(hwyN,.05),enc(hwyS,.05)],bld=[[bx,by,l,w,a,h,s] for bx,by,l,w,a,h,s in B],trees=tr,veh=V,st=[round(v*10) for s in st for v in s],poles=old['poles'],walls=walls,stand=np.round(sm,3).tolist(),mask=rle,
 oval=[[*np.round(o[i],3).tolist(),round(ow[i],3),round(ob[i],1)] for i in range(N)],road=[[*np.round(rr[i],3).tolist(),round(rw2[i],3),round(rb[i],1),int(rtt[i]>.5)] for i in range(rn)],apr=[round(v,2) for v in resamp(mid,[ap],N,i0)[1][0]])
class E(json.JSONEncoder):pass
js=json.dumps(d,separators=(',',':'),default=float);open('scene2.json','w').write(js);print('json',len(js),{k:len(json.dumps(v,default=float)) for k,v in d.items() if k not in('hx','hy')},'veh',len(V)//6,'trees',len(tr)//4,'stalls',len(st))
