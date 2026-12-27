import sys,json,subprocess,os
from faster_whisper import WhisperModel
model,sura,a,b,out=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
url=json.load(open('audio.json'))[sura]
subprocess.run(['ffmpeg','-loglevel','error','-y','-reconnect','1','-reconnect_streamed','1','-ss',str(a),'-t',str(b-a+6),'-i',url,'-ar','16000','-ac','1','x.wav'],check=True)
m=WhisperModel(model,device='cpu',compute_type='int8',cpu_threads=os.cpu_count())
segs,info=m.transcribe('x.wav',language='ar',beam_size=5,vad_filter=False,condition_on_previous_text=False,word_timestamps=True,no_speech_threshold=0.6)
r=[dict(a=round(a+s.start,2),b=round(a+s.end,2),t=s.text.strip(),p=round(s.avg_logprob,2),w=[[round(a+w.start,2),w.word.strip(),round(w.probability,2)] for w in (s.words or [])]) for s in segs]
os.makedirs(os.path.dirname(out),exist_ok=True);json.dump(r,open(out,'w'),ensure_ascii=False)
print(len(r),'segments')
