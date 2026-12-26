import json,sys,re
sys.path.insert(0,'/home/claude/rekey'); from align import *
from cover import stems
def outside(t): return re.sub(r'\([^()]*\)|«[^»]*»','',t)
res=[]
for L in range(19,57):
    d,D,C,A,S=align(L)
    o=json.load(open(f'/home/claude/rekey/out/lesson-{L:02d}-draft.json'))['paragraphs']
    for j,c in enumerate(C):
        if o[j].get('status')=='untranslated':
            res.append({'L':L,'j':j,'kind':'whole','ar':c}); continue
        src=[i for i in range(len(D)) if A[i]==j and (D[i].get('en') or '').strip()]
        if not src: continue
        u=set()
        for i in src: u|=set(stems(D[i]['ar']))
        # tokens of the site paragraph with positions, outside citations only
        toks=[(m.start(),m.end(),m.group()) for m in re.finditer(r'\S+',c)]
        inq=[False]*len(toks); depth=0
        for k,(s,e,w) in enumerate(toks):
            if '(' in w or '«' in w: depth+=w.count('(')+w.count('«')
            inq[k]=depth>0
            depth-=w.count(')')+w.count('»'); depth=max(depth,0)
        miss=[k for k,(s,e,w) in enumerate(toks) if not inq[k] and stems(w) and stems(w)[0] not in u]
        # runs of >=12 consecutive missing (allow gaps of 2)
        runs=[];cur=[]
        for k in miss:
            if cur and k-cur[-1]>3: 
                if len(cur)>=12: runs.append(cur)
                cur=[]
            cur.append(k)
        if len(cur)>=12: runs.append(cur)
        for r in runs:
            s=toks[r[0]][0]; e=toks[r[-1]][1]
            res.append({'L':L,'j':j,'kind':'part','pos':round(s/len(c),2),'ar':c[s:e]})
json.dump(res,open('/home/claude/rekey/gaps.json','w'),ensure_ascii=False,indent=1)
w=sum(len(x['ar'].split()) for x in res)
print(len(res),'segments',w,'words')
for x in res: print(x['L'],x['j'],x['kind'],x.get('pos'),len(x['ar'].split()),x['ar'][:70])
