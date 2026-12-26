import json,sys,re
sys.path.insert(0,'/home/claude/rekey'); from align import *
def stems(t):
    out=[]
    for w in norm(t):
        w=re.sub(r'^(و|ف)?(ال|بال|لل|كال)','',w)
        if len(w)>=3: out.append(w[:4])
    return out
res=[]
for L in range(19,57):
    d,D,C,A,S=align(L)
    for j,c in enumerate(C):
        src=[i for i in range(len(D)) if A[i]==j and (D[i].get('en') or '').strip()]
        if not src: continue
        cs=stems(c); u=set()
        for i in src: u|=set(stems(D[i]['ar']))
        if len(cs)<25: continue
        cov=sum(1 for x in cs if x in u)/len(cs)
        # where is the uncovered run? longest run of uncovered stems
        run=best=0; end=0
        for k,x in enumerate(cs):
            run=run+1 if x not in u else 0
            if run>best: best=run; end=k
        if cov<0.75 or best>=25: res.append((L,j,round(cov,2),best,len(cs)))
json.dump(res,open('/home/claude/rekey/cover.json','w'))
print(len(res)); [print(r) for r in res]
