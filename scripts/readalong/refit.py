"""Re-time a lesson's paragraphs from a transcript, keeping only paragraphs whose
start the recording confirms (opening words heard within a minute of the start).
Usage: refit.py L part audio.flac transcript1.jsonl [...]
part k is the k-th recording after the lesson's own sūra (0 its own); its times
are stored + k*100000 s."""
import sys, json, subprocess, re
import os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from verify import load, window, score, norm, POEM, BASM, R
L=int(sys.argv[1]); part=int(sys.argv[2]); audio=sys.argv[3]; files=sys.argv[4:]
OFF=100000*part
tr=load(files); lo=min(s for s,_,_ in tr); hi=max(e for _,e,_ in tr)
tmp=f'/tmp/refit{L}_{part}.jsonl'
open(tmp,'w').write('\n'.join(json.dumps({'start':s,'end':e,'text':' '.join(ws)},ensure_ascii=False) for s,e,ws in tr))
subprocess.run([sys.executable,os.path.join(os.path.dirname(os.path.abspath(__file__)),'wordtimes_cov.py'),f'{R}/src/data/lessons/{L:02d}.json',tmp,audio,f'/tmp/rw{L}.json'],check=True,capture_output=True)
w=json.load(open(f'/tmp/rw{L}.json')); cov=json.load(open(f'/tmp/rw{L}.json.cov'))
les=json.load(open(f'{R}/src/data/lessons/{L:02d}.json'))
paras=[l for l in les['arabicBody'].split('\n') if l.strip() and not (POEM.match(l.strip()) or BASM.match(l.strip()))]
at=json.load(open(f'{R}/src/data/audioTimings.json')); ra=json.load(open(f'{R}/public/readalong/{L}.json'))
st=at[str(L)]['starts']
# drop this part's old timings
for k in [k for k,v in st.items() if int(v//100000)==part]:
    st.pop(k); ra['t'].pop(k,None)
keep={}
for k,v in w.items():
    ts=[x for x in v if x is not None]
    if not ts or cov.get(k,0)<0.2: continue
    t0=ts[0]-1
    if not (lo<=t0<=hi-5): continue
    if score(norm(paras[int(k)])[:15],window(tr,t0-5,t0+60))>=0.3: keep[k]=(t0,v)
# order must increase
last=-1; good={}
for k in sorted(keep,key=int):
    if keep[k][0]>last: good[k]=keep[k]; last=keep[k][0]
for k,(t0,v) in good.items():
    assert len(v)==len(ra['i'][k])
    st[k]=round(t0+OFF,1); ra['t'][k]=[None if x is None else round(x+OFF,1) for x in v]
# across all recordings, times must still rise with the paragraph
last=-1
for k in sorted(st,key=int):
    if st[k]>last: last=st[k]
    else: st.pop(k); ra['t'].pop(k,None)
at[str(L)]['starts']=dict(sorted(st.items(),key=lambda kv:int(kv[0])))
ra['t']=dict(sorted(ra['t'].items(),key=lambda kv:int(kv[0])))
json.dump(ra,open(f'{R}/public/readalong/{L}.json','w'),ensure_ascii=False,separators=(',',':'))
json.dump(at,open(f'{R}/src/data/audioTimings.json','w'),ensure_ascii=False,indent=2)
print(f'L{L} part{part}: {len(good)} paragraphs timed and confirmed of {len(paras)}')
