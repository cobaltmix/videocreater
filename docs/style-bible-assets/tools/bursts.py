import json,sys,numpy as np
d=json.load(open(sys.argv[1]));rows=d['rows']
TH=float(sys.argv[2]) if len(sys.argv)>2 else 0.015
bursts=[];cur=None
for r in rows:
    if r['chg']>TH:
        if cur and r['t']-cur['end']<=0.5: cur['end']=r['t'];cur['peak']=max(cur['peak'],r['chg']);cur['mad']=max(cur['mad'],r['mad'])
        else:
            cur=dict(start=r['t'],end=r['t'],peak=r['chg'],mad=r['mad']);bursts.append(cur)
for b in bursts: b['kind']='cut' if (b['peak']>0.35 and b['mad']>25 and b['end']-b['start']<=0.3) else ('big' if b['peak']>0.2 else 'small')
json.dump(bursts,open(sys.argv[1].replace('.json','_bursts.json'),'w'))
st=np.array([b['start'] for b in bursts])
def stats(lo,hi,kinds=None):
    s=[b['start'] for b in bursts if lo<=b['start']<hi and (kinds is None or b['kind'] in kinds)]
    g=np.diff(s)
    if len(g)==0: return 'n/a'
    return f"n={len(s)} median={np.median(g):.1f}s p25={np.percentile(g,25):.1f} p75={np.percentile(g,75):.1f} min={g.min():.1f} max={g.max():.1f}"
print('TH',TH,'bursts',len(bursts),{k:sum(b['kind']==k for b in bursts) for k in ('cut','big','small')})
for name,lo,hi in [('0-40',0,40),('40-600',40,600),('0-600',0,600)]:
    print(name,'any change:',stats(lo,hi)); print(name,'cut/big only:',stats(lo,hi,{'cut','big'}))
