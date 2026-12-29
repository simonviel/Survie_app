import os,time
import pyarrow.fs as fs, pyarrow.parquet as pq, pyarrow as pa, pyarrow.compute as pc
from concurrent.futures import ThreadPoolExecutor
p=os.environ.get('HTTPS_PROXY')
ca=os.environ.get('SSL_CERT_FILE') or os.path.expanduser('~/.ccr/ca-bundle.crt')
fs_=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=p,tls_ca_file_path=ca) if 'tls_ca_file_path' in (fs.S3FileSystem.__init__.__doc__ or '') else fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=p)
B=(-74.0,45.0,-67.9,48.75)
base='overturemaps-us-west-2/release/2026-12-16.0/theme=transportation/type=segment'
files=[f.path for f in fs_.get_file_info(fs.FileSelector(base)) if f.path.endswith('.parquet')]
print(len(files),flush=True)
def meta(f):
    pf=pq.ParquetFile(fs_.open_input_file(f)); m=pf.metadata
    names=[m.schema.column(i).path for i in range(m.num_columns)]
    ix={k:names.index('bbox.'+k) for k in('xmin','xmax','ymin','ymax')}
    g=[]
    for r in range(m.num_row_groups):
        s={k:m.row_group(r).column(i).statistics for k,i in ix.items()}
        if any(v is None for v in s.values()): g.append(r);continue
        if s['xmin'].min<B[2] and s['xmax'].max>B[0] and s['ymin'].min<B[3] and s['ymax'].max>B[1]: g.append(r)
    return f,g
t=time.time()
with ThreadPoolExecutor(12) as ex: L=[x for x in ex.map(meta,files) if x[1]]
print([(f[-30:],len(g)) for f,g in L],time.time()-t,flush=True)
cols=['id','geometry','bbox','subtype','class','connectors','road_flags','road_surface','names','routes','speed_limits','access_restrictions','subclass','prohibited_transitions']
def rd(a):
    f,r=a
    t=pq.ParquetFile(fs_.open_input_file(f)).read_row_group(r,columns=cols)
    b=t['bbox'].combine_chunks(); s=lambda k:pc.struct_field(b,k)
    m=pc.and_(pc.and_(pc.less(s('xmin'),B[2]),pc.greater(s('xmax'),B[0])),pc.and_(pc.less(s('ymin'),B[3]),pc.greater(s('ymax'),B[1])))
    m=pc.and_(m,pc.equal(t['subtype'].combine_chunks(),'road')); return t.filter(m)
jobs=[(f,r) for f,g in L for r in g]; print(len(jobs),flush=True)
with ThreadPoolExecutor(8) as ex: T=pa.concat_tables(list(ex.map(rd,jobs)))
pq.write_table(T,'seg.parquet'); print(T.num_rows,time.time()-t); print(T.schema)
