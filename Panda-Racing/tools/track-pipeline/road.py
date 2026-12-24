import numpy as np
from unroll import *
from scipy.ndimage import median_filter as mf
from scipy.interpolate import CubicSpline
O=np.load('oval.npz');q=np.load('un.npz')
wall,yel,bank,n=O['wall'],O['yel'],O['bank'],O['n']
# clean yellow offset (paint gaps, bus stop crossovers)
wd=O['wd'].copy();x=wall[:,0];y=wall[:,1]
bad=(y<-300)&(((x>-135)&(x<-60))|((x>-400)&(x<-265)))
g=np.flatnonzero(~bad);wd=np.interp(np.arange(len(wd)),g,wd[g]);wd=gf(mf(wd,41,mode='wrap'),14,mode='wrap')
bank=gf(mf(bank,31,mode='wrap'),12,mode='wrap')
mid=wall+n*(wd/2)[:,None]
print('width',wd.min(),wd.max())
V=np.clip(it/55000,0,1)**.6*255
A=np.array([(403,312),(405,290),(392,268),(370,255),(340,245),(300,237),(265,225),(235,205),(205,197),(150,195),(50,192),(0,191),(-25,185),(-42,165),(-43,150),(-32,130),(-10,121),(30,113),(100,107),(200,107),(350,108),(410,106),(440,98),(480,72),(530,22),(580,-30),(620,-55),(655,-63),(680,-50),(692,-20),(685,10),(660,45),(620,85),(560,150),(500,207),(470,235),(465,250),(475,268),(500,284)],float)
def res(p,ds=1.):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];u=np.arange(0,s[-1],ds)
    return np.c_[CubicSpline(s,p[:,0])(u),CubicSpline(s,p[:,1])(u)]
def nrm(c):
    d=np.gradient(c,axis=0);d/=np.hypot(*d.T)[:,None];return np.c_[-d[:,1],d[:,0]]
def refine(c,it_=4,thr=100):
    o=np.arange(-14,14.01,.25);w=np.full(len(c),10.)
    for k in range(it_):
        m=nrm(c);X=c[:,None]+m[:,None]*o[None,:,None];D=samp(V,X[...,0],X[...,1])<thr
        sh=np.full(len(c),np.nan);w=sh.copy();mid0=len(o)//2
        for i in range(len(c)):
            if not D[i,mid0-4:mid0+5].any():continue
            j=mid0-4+int(np.flatnonzero(D[i,mid0-4:mid0+5])[0]);a=b=j
            while a>0 and D[i,a-1]:a-=1
            while b<len(o)-1 and D[i,b+1]:b+=1
            if a>0 and b<len(o)-1 and 7<o[b]-o[a]<15.5: sh[i]=(o[a]+o[b])/2;w[i]=o[b]-o[a]
        ok=~np.isnan(sh);print('ok',ok.mean().round(2),np.nanpercentile(w,[5,50,95]))
        idx=np.arange(len(c));sh=np.interp(idx,idx[ok],sh[ok]);w=np.interp(idx,idx[ok],w[ok])
        sh=gf(mf(sh,9),6);c=c+m*sh[:,None];c=res(gf(c,3,axis=0,mode='nearest'))
        w=np.interp(np.linspace(0,1,len(c)),np.linspace(0,1,len(w)),gf(mf(w,15),8))
    return c,w
inf,iw=refine(res(A))
B=np.array([(-118,-289),(-135,-275),(-150,-264),(-175,-260),(-200,-258),(-222,-258),(-238,-262),(-255,-273),(-270,-283)],float)
bs,bw=refine(res(B),4,100)
def near(p):return int(np.hypot(*(mid-p).T).argmin())
# stitch: oval from (after T6) -> bus stop -> oval -> S/F -> T1
s=lambda a:np.roll(mid,-a,axis=0)
i0,i1=near((640,283)),near((-60,-309));j0,j1=near((-385,-309)),near((290,425))
print(i0,i1,j0,j1)
seg1=mid[i0:i1];seg2=mid[np.arange(j0,j1+len(mid))%len(mid)]
def blend(a,b):# cubic hermite between ends
    t0=a[-1]-a[-4];t0/=np.hypot(*t0);t1=b[3]-b[0];t1/=np.hypot(*t1);L=np.hypot(*(b[0]-a[-1]));t=np.linspace(0,1,int(L)+1)[1:-1,None]
    return (2*t**3-3*t**2+1)*a[-1]+(t**3-2*t**2+t)*L*t0+(-2*t**3+3*t**2)*b[0]+(t**3-t**2)*L*t1
P=[seg2,inf,seg1,bs];Wd=[wd[np.arange(j0,j1+len(mid))%len(mid)],iw,wd[i0:i1],bw];Bk=[bank[np.arange(j0,j1+len(mid))%len(mid)],0*iw,bank[i0:i1],0*bw];tag=[0,1,0,2]
out=[];ow=[];ob=[];ot=[]
for k in range(4):
    out.append(P[k]);ow.append(Wd[k]);ob.append(Bk[k]);ot.append(np.full(len(P[k]),tag[k]))
    a,b=P[k],P[(k+1)%4];z=blend(a,b);m=len(z);out.append(z)
    ow.append(np.linspace(Wd[k][-1],Wd[(k+1)%4][0],m));ob.append(np.linspace(Bk[k][-1],Bk[(k+1)%4][0],m));ot.append(np.full(m,3))
R=np.vstack(out);ow=np.concatenate(ow);ob=np.concatenate(ob);ot=np.concatenate(ot)
R=gf(R,3,axis=0,mode='wrap')
L=lambda a:np.hypot(*np.diff(np.r_[a,a[:1]],axis=0).T).sum()
print('road course length',L(R),'official 5729', L(R)/1609.344)
# elevation at mid
np.savez('course.npz',R=R,rw=ow,rb=ob,rt=ot,mid=mid,wall=wall,yel=wall+n*wd[:,None],wd=wd,bank=bank,n=n,inf=inf,iw=iw,bs=bs,bw=bw)
from PIL import Image,ImageDraw
im=Image.open('i2.png').convert('RGB').resize((2100,1600));d=ImageDraw.Draw(im)
f=lambda a:[(p[0]+1050,p[1]+800) for p in a]
d.line(f(R),fill=(255,60,60),width=2);d.line(f(mid),fill=(60,255,60),width=1);d.line(f(wall+n*wd[:,None]),fill=(255,255,0),width=1)
im.crop((180,440,1920,1330)).save('chk.png')
