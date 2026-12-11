"""VAD-segment an audio file and transcribe each segment with Whisper (sherpa-onnx).
Usage: python3 transcribe.py audio_in out.jsonl [start_sec] [end_sec]
Writes one JSON line per segment: {start, end, text}. Resumable: skips segments already written."""
import sys, json, os, subprocess, time
import numpy as np
import sherpa_onnx

M = "/home/claude/models"
audio_in, out = sys.argv[1], sys.argv[2]
t0 = float(sys.argv[3]) if len(sys.argv) > 3 else 0.0
t1 = float(sys.argv[4]) if len(sys.argv) > 4 else None
SR = 16000

cmd = ["ffmpeg", "-loglevel", "error", "-ss", str(t0)]
if t1: cmd += ["-to", str(t1)]
cmd += ["-i", audio_in, "-ar", str(SR), "-ac", "1", "-f", "f32le", "-"]
samples = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32)

# cut ~every 15 s at the quietest 50 ms frame within +-4 s
fr=int(0.05*SR); n=len(samples)//fr
rms=np.sqrt((samples[:n*fr].reshape(n,fr)**2).mean(1)+1e-12)
cuts=[0]; pos=0
while True:
    tgt=pos+300  # 15 s in frames
    if tgt+80>=n: break
    lo,hi=tgt-80,tgt+80
    c=lo+int(np.argmin(np.convolve(rms[lo:hi],np.ones(5)/5,'same')))
    cuts.append(c); pos=c
cuts.append(n)
segs=[(a*fr, samples[a*fr:b*fr]) for a,b in zip(cuts[:-1],cuts[1:])]
print(f"{len(segs)} segments", flush=True)

rec = sherpa_onnx.OfflineRecognizer.from_whisper(
    encoder=f"{M}/sherpa-onnx-whisper-turbo/turbo-encoder.int8.onnx",
    decoder=f"{M}/sherpa-onnx-whisper-turbo/turbo-decoder.int8.onnx",
    tokens=f"{M}/sherpa-onnx-whisper-turbo/turbo-tokens.txt",
    language="ar", task="transcribe", num_threads=2)

done = set()
if os.path.exists(out):
    for line in open(out):
        done.add(round(json.loads(line)["start"], 2))
with open(out, "a") as f:
    for st, smp in segs:
        start = round(t0 + st / SR, 2)
        if start in done: continue
        tic = time.time()
        s = rec.create_stream(); s.set_option("max_tokens_per_second", "20"); s.accept_waveform(SR, smp); rec.decode_stream(s)
        rec_ = {"start": start, "end": round(start + len(smp) / SR, 2), "text": s.result.text.strip()}
        f.write(json.dumps(rec_, ensure_ascii=False) + "\n"); f.flush()
        print(f"{start:8.1f} ({time.time()-tic:.1f}s) {rec_['text'][:60]}", flush=True)
