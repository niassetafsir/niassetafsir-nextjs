import json, re, glob, random, sys
from rapidfuzz.distance import Levenshtein
import os; R=os.environ.get('REPO', os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
DIAC=re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]")
def norm(t):
    t=re.sub(r"\[\d+\]"," ",t); t=DIAC.sub("",t)
    for a,b in (("ٱ","ا"),("أ","ا"),("إ","ا"),("آ","ا"),("ى","ي"),("ة","ه"),("ؤ","و"),("ئ","ي")): t=t.replace(a,b)
    return [w for w in re.sub(r"[^ء-ي\s]"," ",t).split() if len(w)>2]
POEM=re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM=re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
def load(files):
    rs=[]
    for f in files:
        for l in open(f):
            if l.strip(): rs.append(json.loads(l))
    rs.sort(key=lambda r:r['start']); out=[]; last=-9
    for r in rs:
        if r['start']-last<1: continue
        last=r['start']; out.append((r['start'],r['end'],norm(r['text'])))
    return out
def window(tr,a,b): return [w for s,e,ws in tr if e>a and s<b for w in ws]
def score(pw,ww):
    if not pw or not ww: return 0
    S=set(ww); hit=0
    for w in pw:
        if w in S or any(Levenshtein.normalized_similarity(w,x)>=0.75 for x in ww): hit+=1
    return hit/len(pw)
at=json.load(open(f'{R}/src/data/audioTimings.json'))
def check(L, tr, part):  # part k: the k-th recording after the lesson's own (0 own)
    les=json.load(open(f'{R}/src/data/lessons/{L:02d}.json'))
    paras=[l for l in les['arabicBody'].split('\n') if l.strip() and not (POEM.match(l.strip()) or BASM.match(l.strip()))]
    st={int(k):v for k,v in at[str(L)]['starts'].items() if int(v//100000)==part}
    off=100000*part
    lo=min(s for s,_,_ in tr); hi=max(e for _,e,_ in tr)
    rows=[]
    random.seed(L)
    for k,v in sorted(st.items()):
        t=v-off
        if not (lo<=t<=hi-5): rows.append((k,t,None,None)); continue
        pw=norm(paras[k])[:15]
        sc=score(pw,window(tr,t-5,t+60))
        base=sum(score(pw,window(tr,x,x+65)) for x in [random.uniform(lo,hi-65) for _ in range(5)])/5
        rows.append((k,t,round(sc,2),round(base,2)))
    return rows
if __name__=='__main__':
    jobs={}
    B=sorted(glob.glob('baqara_*.jsonl'))
    jobs[(1,0)]=['lesson01.jsonl']
    for L in range(2,8): jobs[(L,0)]=B
    for L in (8,9,10): jobs[(L,0)]=sorted(glob.glob('imran_*.jsonl'))
    for f in glob.glob('np_*.jsonl'):
        L=int(f[3:-6]); jobs[(L,1)]=[f]
    tot=0; bad=0; out={}
    for (L,part),files in sorted(jobs.items()):
        tr=load(files); rows=check(L,tr,part)
        sus=[r for r in rows if r[2] is not None and r[2]<0.2 and r[2]<=r[3]+0.05]
        n=sum(1 for r in rows if r[2] is not None)
        tot+=n; bad+=len(sus)
        out[f'{L}-{part}']=rows
        print(f'L{L} {"next" if part else "own "}: {n} checked, {len(sus)} suspect', [ (r[0],round(r[1]),r[2]) for r in sus][:8])
    print('TOTAL',tot,'suspect',bad)
    json.dump(out,open('/tmp/verify.json','w'))
