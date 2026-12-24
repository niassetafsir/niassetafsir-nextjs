"""Per-word start times for a lesson's printed Arabic, from the chunk transcript.
Usage: python3 wordtimes.py lesson.json transcript.jsonl audio out.json"""
import sys, json, re, subprocess
import numpy as np
from rapidfuzz.process import cdist
from rapidfuzz.distance import Levenshtein
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))

lesson = json.load(open(sys.argv[1]))
tr = sorted((json.loads(l) for l in open(sys.argv[2])), key=lambda r: r["start"])
SR = 16000
samples = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", sys.argv[3], "-ar", str(SR), "-ac", "1",
                                        "-f", "f32le", "-"], capture_output=True, check=True).stdout, dtype=np.float32)

POEM = re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM = re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
DIAC = re.compile(r"[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]")
def norm(t):
    t = re.sub(r"\[\d+\]", " ", t)
    t = DIAC.sub("", t)
    for a, b in (("ٱ", "ا"), ("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ى", "ي"), ("ة", "ه"), ("ؤ", "و"), ("ئ", "ي")):
        t = t.replace(a, b)
    t = re.sub(r"[^ء-ي\s]", " ", t)
    return t.split()

# ---- transcript words with times spread over voiced audio inside each chunk
FR = int(0.02 * SR)
B, B_time = [], []
for r in tr:
    ws = norm(r["text"])
    if not ws: continue
    seg = samples[int(r["start"] * SR):int(r["end"] * SR)]
    n = max(len(seg) // FR, 1)
    rms = np.sqrt((seg[:n * FR].reshape(n, FR) ** 2).mean(1) + 1e-12) if len(seg) >= FR else np.ones(1)
    thr = max(0.01, 0.3 * np.percentile(rms, 90))
    voiced = (np.convolve(rms > thr, np.ones(5), "same") > 0).astype(float)
    if voiced.sum() == 0: voiced[:] = 1
    cum = np.concatenate([[0], np.cumsum(voiced)]) / voiced.sum()    # fraction of speech before frame k
    chars = np.array([len(w) + 1 for w in ws], float)
    frac = np.concatenate([[0], np.cumsum(chars)])[:-1] / chars.sum()  # speech fraction where each word starts
    for w, f in zip(ws, frac):
        k = int(np.searchsorted(cum, f, side="right")) - 1
        B.append(w); B_time.append(r["start"] + max(k, 0) * 0.02)

# ---- printed words
lines = [l for l in lesson["arabicBody"].split("\n") if l.strip()]
paras = []
for l in lines:
    if POEM.match(l.strip()) or BASM.match(l.strip()): continue
    paras.append(l)
A, A_para = [], []
for pi, p in enumerate(paras):
    for w in norm(p):
        A.append(w); A_para.append(pi)

sim = cdist(A, B, scorer=Levenshtein.normalized_similarity, dtype=np.float32, workers=-1)
S = np.where(sim >= 0.75, 2.0 * sim, -1.0).astype(np.float32)
sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from align_nw import nw
pairs = nw(S, np.float32(0.4))
t = np.full(len(A), np.nan)
for a, b in pairs: t[a] = B_time[b]
# enforce monotonic anchors (drop any that go backwards)
last = -1
for i in range(len(t)):
    if not np.isnan(t[i]):
        if t[i] < last: t[i] = np.nan
        else: last = t[i]
anch = ~np.isnan(t)
cov = {}
for pi in range(len(paras)):
    ws = [i for i, x in enumerate(A_para) if x == pi]
    if ws: cov[str(pi)] = round(float(anch[ws].mean()), 2)
json.dump(cov, open(sys.argv[4] + ".cov", "w"))
# interpolate between anchors by character position; leave words after the last anchor / before first untimed
idx = np.where(~np.isnan(t))[0]
cpos = np.cumsum([0] + [len(w) + 1 for w in A[:-1]])
if len(idx):
    inside = np.arange(idx[0], idx[-1] + 1)
    t[inside] = np.interp(cpos[inside], cpos[idx], t[idx])

words = {}
for pi in range(len(paras)):
    ws = [i for i, x in enumerate(A_para) if x == pi]
    ts = [None if np.isnan(t[i]) else round(float(t[i]), 1) for i in ws]
    if any(v is not None for v in ts): words[str(pi)] = ts
print(len(pairs), "anchors of", len(A), "words;", len(words), "paragraphs timed")
json.dump(words, open(sys.argv[4], "w"), separators=(",", ":"))
