import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pyarrow.parquet as pq, json, os, shapely, sys, requests, re, fsspec
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
x0,x1,y0,y1=-81.0850,-81.0540,29.1755,29.1960
B='https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
def ls(p):
    out=[];tok=''
    while 1:
        r=requests.get(B,params={'list-type':'2','prefix':p,**({'continuation-token':tok} if tok else {})}).text
        out+=re.findall('<Key>([^<]+parquet)</Key>',r)
        m=re.search('<NextContinuationToken>([^<]+)',r)
        if not m:return out
        tok=m[1]
h=fsspec.filesystem('http')
def one(k):
    for a in range(3):
        try:
            with h.open(B+k,block_size=2**20) as f:
                pf=pq.ParquetFile(f);md=pf.metadata
                idx={md.row_group(0).column(j).path_in_schema:j for j in range(md.num_columns)} if md.num_row_groups else {}
                keep=[]
                for i in range(md.num_row_groups):
                    g=md.row_group(i);s=lambda n:g.column(idx[n]).statistics
                    if s('bbox.xmin').min<x1 and s('bbox.xmax').max>x0 and s('bbox.ymin').min<y1 and s('bbox.ymax').max>y0: keep.append(i)
                if not keep:return []
                t=pf.read_row_groups(keep,columns=[c for c in ['id','subtype','class','subclass','surface','names','height','geometry','bbox','source_tags'] if c in pf.schema_arrow.names])
                b=t['bbox']
                m=pc.and_(pc.and_(pc.less(pc.struct_field(b,'xmin'),x1),pc.greater(pc.struct_field(b,'xmax'),x0)),pc.and_(pc.less(pc.struct_field(b,'ymin'),y1),pc.greater(pc.struct_field(b,'ymax'),y0)))
                return t.filter(m).drop(['bbox']).to_pylist()
        except Exception as e: err=e
    print('ERR',k,err);return []
for th,ty in [('base','land_use'),('base','infrastructure'),('base','water'),('transportation','segment'),('buildings','building'),('base','land')]:
    ks=ls(f'release/2026-12-16.0/theme={th}/type={ty}/')
    with ThreadPoolExecutor(12) as ex: rows=[r for q in ex.map(one,ks) for r in q]
    for r in rows:
        r['geometry']=json.loads(shapely.to_geojson(shapely.from_wkb(r['geometry']))); r['names']=(r.get('names') or {}).get('primary'); r['source_tags']=dict(r.get('source_tags') or [])
    json.dump(rows,open(f'/tmp/w/ov_{ty}.json','w'),default=str)
    print(ty,len(ks),len(rows),Counter((r.get('subtype'),r.get('class')) for r in rows).most_common(30),[r['names'] for r in rows if r['names']][:50],flush=True)
