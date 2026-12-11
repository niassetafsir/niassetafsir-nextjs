"""Build public/readalong/<id>.json for one lesson.
Usage: python3 build_readalong.py lesson.json words.json vocab_out_dir out.json
Run after wordtimes.py (words.json). Tokenises the printed Arabic exactly as the
site's ReadAlong.tsx does, glosses each word (vocab.py logic), and writes
{"t": word times per paragraph, "v": glossary, "i": glossary index per word}."""
import json, re, sys, subprocess, os
lesson = json.load(open(sys.argv[1])); words = json.load(open(sys.argv[2])); out = sys.argv[4]
POEM = re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM = re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
DIAC = "ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ"
RUN = re.compile(f"[ء-يٱ{DIAC}]+"); DIACRE = re.compile(f"[{DIAC}]")
paras = [l for l in lesson['arabicBody'].split('\n') if l.strip() and not (POEM.match(l.strip()) or BASM.match(l.strip()))]
data = {"paras": []}
for pi, p in enumerate(paras):
    p = re.sub(r"\[\d+\]", "", p).strip(); segs = []; z = []; sent = 0; pos = 0; wi = 0
    for m in RUN.finditer(p):
        if not DIACRE.sub("", m.group()): continue
        if wi > 0 and re.search(r"[.؟!:؛]", p[pos:m.start()]): sent += 1
        segs.append([m.group(), wi]); z.append(sent); wi += 1; pos = m.end()
    t = words.get(str(pi))
    if t is not None and len(t) != wi: print('word-count mismatch in paragraph', pi); t = None
    data["paras"].append({"s": segs, "z": z, "t": t})
tmp = os.path.join(sys.argv[3], 'data.json'); json.dump(data, open(tmp, 'w'), ensure_ascii=False)
subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), 'vocab.py'), tmp, os.path.join(sys.argv[3], 'vocab.json')], check=True)
v = json.load(open(os.path.join(sys.argv[3], 'vocab.json')))
json.dump({"t": words, "v": v['v'], "i": v['p']}, open(out, 'w'), ensure_ascii=False, separators=(',', ':'))
print('wrote', out)
