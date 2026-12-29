import pyarrow.parquet as pq, numpy as np, shapely, pickle, time
from shapely import wkb
t0=time.time()
V=['motorway','trunk','primary','secondary','tertiary','unclassified','residential']
T=pq.read_table('seg.parquet'); 
import pyarrow.compute as pc, pyarrow as pa
T=T.filter(pc.is_in(T['class'],pa.array(V)))
q=pq.read_table('qc.parquet'); P=shapely.unary_union([wkb.loads(b) for b in q['geometry'].to_pylist()])
P=shapely.simplify(P,0.0005); shapely.prepare(P)
G=shapely.from_wkb(T['geometry'].to_numpy(zero_copy_only=False))
c=shapely.line_interpolate_point(G,.5,normalized=True)
ok=shapely.contains(P,c); print('QC',ok.sum(),len(ok),time.time()-t0,flush=True)
ok=pa.array(ok);T=T.filter(ok);G=G[ok.to_numpy(zero_copy_only=False)]
co,ix=shapely.get_coordinates(G,return_index=True)
R=6371000;rad=np.radians
d=np.hypot(np.diff(co[:,0])*np.cos(rad(co[:-1,1])),np.diff(co[:,1]))*np.pi/180*R; same=ix[1:]==ix[:-1]
L=np.bincount(ix[1:][same],d[same],len(G))
D={k:T[k].to_pylist() for k in('class','connectors','road_flags','road_surface','names','routes','access_restrictions','speed_limits','subclass')}
nid={};E=[]
for i in range(len(G)):
    cl=D['class'][i]; bw=fw=True; 
    for a in D['access_restrictions'][i] or []:
        w=a['when'] or {}
        if a['access_type']!='denied' or w.get('during') or w.get('vehicle') : continue
        md=w.get('mode'); 
        if md and not set(md)&{'motor_vehicle','car'}: continue
        if w.get('using') or w.get('recognized'): continue
        h=w.get('heading')
        if a.get('between'): continue
        if h=='backward': bw=False
        elif h=='forward': fw=False
        else: bw=fw=False
    if not(bw or fw): continue
    br=[(f['between'] or [0,1]) for f in D['road_flags'][i] or [] if 'is_bridge' in (f['values'] or [])]
    ln=any('is_link' in (f['values'] or []) for f in D['road_flags'][i] or [])
    un=[(f['between'] or [0,1]) for f in D['road_surface'][i] or [] if f['value'] in('unpaved','gravel','dirt')]
    ref=next((r['ref'] for r in D['routes'][i] or [] if r['ref'] and (r['network'] or '').startswith('CA')),None)
    nm=(D['names'][i] or {}).get('primary')
    sp=[s['max_speed']['value'] for s in D['speed_limits'][i] or [] if s['max_speed']]
    C=D['connectors'][i]
    for a,b in zip(C,C[1:]):
        x,y=a['at'],b['at']
        if y<=x: continue
        mid=(x+y)/2
        B=sum(max(0,min(y,v)-max(x,u)) for u,v in br)*L[i]
        U=any(u<=mid<=v for u,v in un)
        E.append((nid.setdefault(a['connector_id'],len(nid)),nid.setdefault(b['connector_id'],len(nid)),(y-x)*L[i],V.index(cl),fw,bw,B,U,sp[0] if sp else 0,ln,i,x,y,ref,nm))
# Virages interdits : (segment d'où on vient, nœud, segment où on irait, sens de ce segment). Les suites de plusieurs segments sont laissées de côté.
sid={x:i for i,x in enumerate(T['id'].to_pylist())}; X=[]
for i,l in enumerate(T['prohibited_transitions'].to_pylist()):
    for p in l or []:
        w=p['when'] or {}; q=p['sequence'] or []
        md=w.get('mode')
        if len(q)!=1 or w.get('during') or w.get('vehicle') or w.get('using') or w.get('recognized') or (md and not set(md)&{'motor_vehicle','car'}): continue
        if q[0]['segment_id'] in sid and q[0]['connector_id'] in nid: X.append((i,w.get('heading'),nid[q[0]['connector_id']],sid[q[0]['segment_id']],p['final_heading']))
print('virages interdits',len(X))
pickle.dump((V,G,E,len(nid),X),open('g.pkl','wb')); print(len(E),len(nid),time.time()-t0)
