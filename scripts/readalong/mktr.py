import sys,json,glob
lo,hi=float(sys.argv[1]),float(sys.argv[2]);rs=[]
for f in glob.glob('baqara_*.jsonl'):
    for l in open(f):
        if l.strip(): rs.append(json.loads(l))
rs=sorted([r for r in rs if lo<=r['start']<hi],key=lambda r:r['start']);out=[];last=-9
for r in rs:
    if r['start']-last<1: continue
    last=r['start'];out.append(r)
open(sys.argv[3],'w').write('\n'.join(json.dumps(r,ensure_ascii=False) for r in out));print(len(out),out[-1]['end'])
