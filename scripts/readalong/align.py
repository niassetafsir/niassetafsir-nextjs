"""Align a timestamped Whisper transcript (jsonl) to a lesson's Arabic paragraphs.
Usage: python3 align.py lesson.json transcript.jsonl out_prefix"""
import sys, json, re
import numpy as np
from rapidfuzz.process import cdist
from rapidfuzz.distance import Levenshtein
import numba

lesson = json.load(open(sys.argv[1]))
tr = [json.loads(l) for l in open(sys.argv[2])]
tr.sort(key=lambda r: r["start"])
out = sys.argv[3]

POEM = re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM = re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
DIAC = re.compile(r"[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]")

def norm(t):
    t = re.sub(r"\[\d+\]", " ", t)
    t = DIAC.sub("", t)
    t = t.replace("ٱ", "ا").replace("أ", "ا").replace("إ", "ا").replace("آ", "ا")
    t = t.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    t = t.replace("ࣰ", "").replace("ۖ", "").replace("ۚ", "")
    t = re.sub(r"[^ء-ي\s]", " ", t)
    return t.split()

# paragraphs as the site counts them: non-empty lines; siteIndex skips poem/basmala lines
lines = [l for l in lesson["arabicBody"].split("\n") if l.strip()]
paras, site_i = [], 0
for raw_i, l in enumerate(lines):
    poem = bool(POEM.match(l.strip()) or BASM.match(l.strip()))
    paras.append({"rawIndex": raw_i, "siteIndex": None if poem else site_i, "text": l})
    if not poem: site_i += 1

A, A_para = [], []
for pi, p in enumerate(paras):
    for w in norm(p["text"]):
        A.append(w); A_para.append(pi)

B, B_time = [], []
for r in tr:
    ws = norm(r["text"])
    for k, w in enumerate(ws):
        B.append(w); B_time.append(r["start"] + (r["end"] - r["start"]) * k / max(len(ws), 1))
print(len(A), "text words;", len(B), "transcript words")

sim = cdist(A, B, scorer=Levenshtein.normalized_similarity, dtype=np.float32, workers=-1)
S = np.where(sim >= 0.75, 2.0 * sim, -1.0).astype(np.float32)

@numba.njit(cache=True)
def nw(S, gap):
    n, m = S.shape
    H = np.zeros((n + 1, m + 1), np.float32)
    P = np.zeros((n + 1, m + 1), np.uint8)
    for i in range(1, n + 1):
        H[i, 0] = -gap * i; P[i, 0] = 1
    for j in range(1, m + 1):
        H[0, j] = -gap * j; P[0, j] = 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d = H[i-1, j-1] + S[i-1, j-1]; u = H[i-1, j] - gap; l = H[i, j-1] - gap
            if d >= u and d >= l: H[i, j] = d; P[i, j] = 0
            elif u >= l: H[i, j] = u; P[i, j] = 1
            else: H[i, j] = l; P[i, j] = 2
    pairs = []
    i, j = n, m
    while i > 0 and j > 0:
        if P[i, j] == 0:
            if S[i-1, j-1] > 0: pairs.append((i-1, j-1))
            i -= 1; j -= 1
        elif P[i, j] == 1: i -= 1
        else: j -= 1
    return pairs[::-1]

pairs = nw(S, np.float32(0.4))
match = {a: b for a, b in pairs}

rows = []
for pi, p in enumerate(paras):
    idx = [k for k, x in enumerate(A_para) if x == pi]
    m = [match[k] for k in idx if k in match]
    times = [B_time[b] for b in m]
    rows.append({
        "rawIndex": p["rawIndex"], "siteIndex": p["siteIndex"], "words": len(idx),
        "matched": len(m), "coverage": round(len(m) / max(len(idx), 1), 2),
        "start": round(float(np.median(times[:3])), 1) if times else None,
        "end": round(float(np.median(times[-3:])), 1) if times else None,
        "opening": " ".join(p["text"].split()[:8]),
    })

# enforce monotonic starts; flag paragraphs whose start breaks order or is thinly matched
prev = 0.0
for r in rows:
    r["confidence"] = "high" if r["coverage"] >= 0.5 else "medium" if r["coverage"] >= 0.25 else "low"
    if r["start"] is None or r["start"] < prev:
        r["confidence"] = "low"; r["start"] = None
    else:
        prev = r["start"]

json.dump({"lesson": lesson["id"], "audio": lesson.get("arabicAudioUrl"), "paragraphs": rows},
          open(out + ".json", "w"), ensure_ascii=False, indent=1)
print("matched words:", len(match), "of", len(A))
from collections import Counter
print(Counter(r["confidence"] for r in rows))
