import os, json, sys
import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor
from shapely import wkb
f_=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
base='overturemaps-us-west-2/release/2026-12-16.0/theme=divisions/type=division'
def one(p):
    pf=pq.ParquetFile(f_.open_input_file(p)); m=pf.metadata; n=[m.schema.column(i).path for i in range(m.num_columns)]; r=[]
    for g in range(m.num_row_groups):
        a={k:m.row_group(g).column(n.index('bbox.'+k)).statistics for k in('xmin','xmax','ymin','ymax')}
        if a['xmin'] and not(a['xmin'].min<-67.9 and a['xmax'].max>-74 and a['ymin'].min<48.75 and a['ymax'].max>45): continue
        t=pf.read_row_group(g,columns=['subtype','class','region','names','geometry','hierarchies','population'])
        r+=t.filter(pc.equal(t['region'],'CA-QC')).to_pylist()
    return r
out=[]
with ThreadPoolExecutor(8) as e:
    for r in e.map(one,[x.path for x in f_.get_file_info(fs.FileSelector(base))]): out+=r
# Villes, villages et quartiers où aller, vers public/lieux-qc.json : [nom, latitude, longitude, MRC ou ville, rang]
R={'city':0,'town':1,'village':2}
vus={}
for x in out:
    lon,lat=wkb.loads(x['geometry']).coords[0]
    if x['subtype'] not in('locality','macrohood','neighborhood') or not(45<=lat<=48.75 and -74<=lon<=-67.9): continue
    h=(x['hierarchies'] or [[]])[0]; n=x['names']['primary']
    par=next((q['name'] for q in reversed(h) if q['subtype'] in('locality','county') and q['name']!=n),'')
    rang=R.get(x['class'],3) if x['subtype']=='locality' else 4
    c=(n,round(lat,2),round(lon,2))
    if c not in vus or vus[c][4]>rang: vus[c]=[n,round(lat,4),round(lon,4),par,rang]
l=sorted(vus.values(),key=lambda x:(x[4],x[0]))
json.dump(l,open('lieux-qc.json','w'),ensure_ascii=False,separators=(',',':')); print(len(l))
