import numpy as np,cv2,json,shapely
from shapely.geometry import shape
from frame import *
cv2.setNumThreads(4)
r=np.load('r2.npz');it,zg,top,gap,bld,wat,ta=[r[k] for k in('it','zg','top','gap','bld','wat','ta')]
H_,W_=it.shape
V=(np.clip(it/55000,0,1)**.6*255).astype('f4');Vt=(np.clip(ta/55000,0,1)**.6*255).astype('f4')
h=np.where(top<-50,0,top-zg)
px=lambda x,y:np.c_[(np.asarray(x)+HX)/RES,(np.asarray(y)+HY)/RES]
def geo(ty):
    out=[]
    for q in json.load(open(f'ov_{ty}.json')):
        g=shapely.transform(shape(q['geometry']),lambda a:np.c_[to_xy(*t.transform(a[:,0],a[:,1]))])
        out.append((q,g))
    return out
def rast(gs,buf=0):
    m=np.zeros((H_,W_),'u1')
    for g in gs:
        if buf:g=g.buffer(buf)
        for p in getattr(g,'geoms',[g]):
            if p.geom_type!='Polygon' or p.is_empty:continue
            e=np.array(p.exterior.coords);cv2.fillPoly(m,[np.round(px(e[:,0],e[:,1])*16).astype(int)],1,shift=4)
            for i in p.interiors:
                e=np.array(i.coords);cv2.fillPoly(m,[np.round(px(e[:,0],e[:,1])*16).astype(int)],0,shift=4)
    return m>0
K=lambda r_:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r_+1,)*2)
op=lambda m,r_:cv2.morphologyEx(m.astype('u1'),cv2.MORPH_OPEN,K(r_))>0
cl=lambda m,r_:cv2.morphologyEx(m.astype('u1'),cv2.MORPH_CLOSE,K(r_))>0
def area(m,mn,mx=1e12):
    n,l,s,_=cv2.connectedComponentsWithStats(m.astype('u1'),connectivity=4);k=(s[:,4]>=mn)&(s[:,4]<mx);k[0]=False;return k[l]
if __name__=='__main__':
    inf=geo('infrastructure');wt=geo('water');bd=geo('building');lu=geo('land_use')
    B=area(op(cl(bld,2),2),60)
    osmb=rast([g for q,g in bd if g.area>40]);B2=B|(osmb&(h>2.2))
    water=rast([g for q,g in wt if q['subtype'] in('water','lake','pond','reservoir','human_made')]);water|=area(cl(wat,2),400);water&=~B2
    smooth=cv2.medianBlur(V.astype('u1'),3).astype('f4')
    sm=cv2.GaussianBlur(V,(0,0),1.6);bright=(np.where(abs(sm-smooth)<25,sm,smooth)>169)&~water
    bright_f=np.where(gap&(h>1),False,bright)
    grass=op(bright_f,4);grass=cv2.dilate(grass.astype('u1'),K(1))>0;grass&=bright_f
    # trees hide ground: treat canopy ground as grass
    tree=(h>3)&~(cv2.dilate(B2.astype('u1'),K(2))>0);tree=op(tree,2)
    grass|=cv2.dilate(tree.astype('u1'),K(1))>0;grass=cl(grass,1)&~B2&~water
    apron=rast([g for q,g in inf if q['class'] in('apron',) and g.area>100])
    ped=rast([g for q,g in lu if q['class']=='pedestrian'])
    grass=area(grass,120)
    hole=area(~grass,80);grass=~hole&~B2&~water
    np.savez('cls.npz',B=B2,water=water,grass=grass,tree=tree,apron=apron,ped=ped,h=h.astype('f4'),V=V,Vt=Vt)
    for n,m in dict(B=B2,water=water,grass=grass,tree=tree,apron=apron,ped=ped).items():print(n,m.mean().round(3))
    rgb=np.zeros((H_,W_,3),'u1');rgb[...]=(90,95,103);rgb[(V<100)]=(45,48,54);rgb[grass]=(90,125,65);rgb[water]=(30,90,120);rgb[ped]=(200,170,140);rgb[apron]=(190,190,185);rgb[tree]=(30,70,30);rgb[B2]=(235,235,240)
    cv2.imwrite('cls.png',cv2.resize(rgb[...,::-1],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
