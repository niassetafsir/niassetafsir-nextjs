"""Bring the read-along word data back in line after a lesson body is edited.

Usage: python3 scripts/readalong/resync_changed_paragraphs.py <git ref>   (e.g. HEAD)

For every paragraph whose text differs from <git ref>, the old and new words are
lined up (unvowelled, letter for letter). A word that survives keeps its time and
its glossary entry; a new word is glossed by vocab.py and timed by interpolating
between the timed words on either side (or left untimed). Paragraph count must
not change: use join-split-fragments.py for that. Afterwards run fix_glosses.py,
build_rootmap.py and quran_roots.py."""
import json, re, os, sys, subprocess, difflib, tempfile, unicodedata
R = os.path.join(os.path.dirname(__file__), '..', '..')
REF = sys.argv[1] if len(sys.argv) > 1 else 'HEAD'
POEM = re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM = re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
DIAC = "\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640"
RUN = re.compile(f"[ء-يٱ{DIAC}]+"); DIACRE = re.compile(f"[{DIAC}]")
def paras(body): return [l for l in body.split('\n') if l.strip() and not (POEM.match(l.strip()) or BASM.match(l.strip()))]
def toks(p):
    p = re.sub(r"\[\d+\]", "", p)
    return [m.group() for m in RUN.finditer(p) if DIACRE.sub('', m.group())]
def norm(w):
    w = DIACRE.sub('', unicodedata.normalize('NFC', w))
    return re.sub('[أإآٱا]', 'ا', w).replace('ى', 'ي').replace('ة', 'ه')

changed = 0
for L in range(1, 57):
    fn = f'{R}/src/data/lessons/{L:02d}.json'; ra_fn = f'{R}/public/readalong/{L}.json'
    if not os.path.exists(ra_fn): continue
    new = paras(json.load(open(fn))['arabicBody'])
    try: old = paras(json.loads(subprocess.check_output(['git', 'show', (f'{REF}:' if REF != ':' else ':') + f'src/data/lessons/{L:02d}.json'], cwd=R))['arabicBody'])
    except subprocess.CalledProcessError: continue
    if len(old) != len(new): sys.exit(f'L{L}: paragraph count changed ({len(old)} → {len(new)}); not handled here')
    ra = json.load(open(ra_fn)); todo = []
    for pi, (a, b) in enumerate(zip(old, new)):
        if a == b or str(pi) not in ra['i']: continue
        ta, tb = toks(a), toks(b)
        if len(ta) != len(ra['i'][str(pi)]): print(f'L{L} ¶{pi}: old data did not fit its text; skipped'); continue
        ti = ra['t'].get(str(pi)); gi = ra['i'][str(pi)]
        nt, ng = [None] * len(tb), [None] * len(tb)
        for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, [norm(w) for w in ta], [norm(w) for w in tb], autojunk=False).get_opcodes():
            if op == 'equal':
                for k in range(i2 - i1):
                    ng[j1 + k] = gi[i1 + k]
                    if ti: nt[j1 + k] = ti[i1 + k]
        todo.append((pi, tb, nt, ng, ti is not None))
    if not todo: continue
    # gloss the new words with vocab.py, one synthetic paragraph per changed one
    tmpd = tempfile.mkdtemp()
    data = {'paras': [{'s': [[w, k] for k, w in enumerate(tb)], 'z': [0] * len(tb), 't': None} for _, tb, _, _, _ in todo]}
    json.dump(data, open(f'{tmpd}/data.json', 'w'), ensure_ascii=False)
    subprocess.run([sys.executable, f'{R}/scripts/readalong/vocab.py', f'{tmpd}/data.json', f'{tmpd}/vocab.json'], check=True, stdout=subprocess.DEVNULL)
    vb = json.load(open(f'{tmpd}/vocab.json'))
    index = {tuple(e): n for n, e in enumerate(ra['v'])}
    for k, (pi, tb, nt, ng, timed) in enumerate(todo):
        sub = vb['p'][str(k)]
        for j in range(len(tb)):
            if ng[j] is None:
                e = tuple(vb['v'][sub[j]])
                if e not in index: index[e] = len(ra['v']); ra['v'].append(list(e))
                ng[j] = index[e]
        if timed:   # interpolate times for new words between timed neighbours
            for j in range(len(nt)):
                if nt[j] is not None: continue
                lo = next((x for x in range(j - 1, -1, -1) if nt[x] is not None), None)
                hi = next((x for x in range(j + 1, len(nt)) if nt[x] is not None), None)
                if lo is not None and hi is not None and 0 <= nt[hi] - nt[lo] < 60:
                    nt[j] = round(nt[lo] + (nt[hi] - nt[lo]) * (j - lo) / (hi - lo), 2)
            ra['t'][str(pi)] = nt
        ra['i'][str(pi)] = ng
        if 'q' in ra: ra['q'].pop(str(pi), None)   # quran_roots.py rebuilds these
        changed += 1
    json.dump(ra, open(ra_fn, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'L{L}: {len(todo)} paragraph(s) re-synced')
print(changed, 'paragraphs re-synced')
