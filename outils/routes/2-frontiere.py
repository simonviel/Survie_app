import os
import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow.compute as pc, pyarrow as pa
from concurrent.futures import ThreadPoolExecutor
f_=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'))
base='overturemaps-us-west-2/release/2026-12-16.0/theme=divisions/type=division_area'
out=[]
def one(p):
    pf=pq.ParquetFile(f_.open_input_file(p)); m=pf.metadata; n=[m.schema.column(i).path for i in range(m.num_columns)]
    r=[]
    for g in range(m.num_row_groups):
        a={k:m.row_group(g).column(n.index('bbox.'+k)).statistics for k in('xmin','xmax','ymin','ymax')}
        if a['xmin'] and not(a['xmin'].min<-66 and a['xmax'].max>-70 and a['ymin'].min<48 and a['ymax'].max>50): continue
        k=pf.read_row_group(g,columns=['subtype','region','class'])
        if 'CA-QC' in pc.unique(k['region']).to_pylist() :
            t=pf.read_row_group(g,columns=['subtype','region','class','geometry'])
            r.append(t.filter(pc.and_(pc.equal(t['region'],'CA-QC'),pc.equal(t['subtype'],'region'))))
    return r
ps=[x.path for x in f_.get_file_info(fs.FileSelector(base))]
with ThreadPoolExecutor(8) as e:
    for r in e.map(one,ps): out+=r
T=pa.concat_tables(out); print(T.num_rows,T['class'].to_pylist()); pq.write_table(T,'qc.parquet')
