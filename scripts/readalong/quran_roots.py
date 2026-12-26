"""Give the words of quoted āyāt their Qurʾānic Arabic Corpus root.

Usage: python3 scripts/readalong/quran_roots.py            (all lessons, writes)

The read-along card takes its root from camel-tools, which reads one word at a
time and guesses. Where the Shaykh quotes an āya, the hand-tagged Quranic Arabic
Corpus already knows each word's root (src/data/verseRoots.json, re-keyed to this
Warsh text). This finds every citation verseCitations.json places, lines the
span's words up against the āya's words, and records the corpus root for each
word whose letters agree with the āya's word exactly once stripped of vowels.
A word that does not agree gets nothing and keeps the analyser's root.

Writes "q": {para: {word: [mufradat_root, lisan_root, 1 if the analyser's root differs]}} into
public/readalong/<id>.json. Re-run after build_readalong.py or
build-verse-citations.js."""
import json, re, os, difflib, unicodedata
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
P = lambda *a: os.path.join(ROOT, *a)
POEM = re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM = re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
DIAC = "\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640"
RUN = re.compile(f"[ء-يٱ{DIAC}]+"); DIACRE = re.compile(f"[{DIAC}]")

def norm(w):
    w = unicodedata.normalize('NFC', w)
    w = DIACRE.sub('', w)
    w = re.sub('[أإآٱا]', 'ا', w).replace('ى', 'ي').replace('ة', 'ه').replace('ؤ', 'و').replace('ئ', 'ي')
    return w.replace('ء', '')

cites = json.load(open(P('src/data/verseCitations.json')))
vtext = json.load(open(P('src/data/verse_text.json')))
vroots = json.load(open(P('src/data/verseRoots.json')))
rootmap = json.load(open(P('public/data/rootmap.json')))
lis_of = {}
for lx, ls in rootmap.values():
    if lx and ls: lis_of.setdefault(lx, ls)
lisan_dir = P('public/data/lisan'); lex_dir = P('public/data/lex')

def verses(ref):
    a, _, b = ref.partition('-')
    s, x = map(int, a.split(':')); y = int(b.split(':')[1]) if b else x
    out = []
    for ay in range(x, y + 1):
        k = f'{s}:{ay}'
        if k in vtext: out += list(zip(vtext[k]['ar'].split(), vroots[k]))
    return out

def entry(r):
    lx = r if os.path.exists(f'{lex_dir}/{r}.json') else None
    ls = lis_of.get(r) or (r if os.path.exists(f'{lisan_dir}/{r}.json') else None)
    return [lx, ls] if (lx or ls) else None

tot = hit = 0
for L in range(1, 57):
    fn = P(f'public/readalong/{L}.json')
    if not os.path.exists(fn) or str(L) not in cites: continue
    d = json.load(open(fn)); lesson = json.load(open(P(f'src/data/lessons/{L:02d}.json')))
    paras = [l for l in lesson['arabicBody'].split('\n') if l.strip() and not (POEM.match(l.strip()) or BASM.match(l.strip()))]
    q = {}
    for pi, sp in cites[str(L)].items():
        if int(pi) >= len(paras): continue
        p = paras[int(pi)]
        toks = [(m.start(), m.end(), m.group()) for m in RUN.finditer(p) if DIACRE.sub('', m.group())]
        if str(pi) in d['i'] and len(d['i'][str(pi)]) != len(toks): continue  # tokenisation disagrees: leave it
        spans = []
        for rx in (re.compile(r'\(([^()]{2,400})\)'), re.compile(r'«([^»]{2,400})»')):
            for m in rx.finditer(p):
                if re.search(r'[.{}]', m.group(1).strip()): continue
                spans.append((m.start(1), m.end(1)))
        for si, ref in sp.items():
            if int(si) >= len(spans): continue
            a, b = spans[int(si)]
            idx = [i for i, (s, e, _) in enumerate(toks) if s >= a and e <= b]
            vw = verses(ref)
            if not idx or not vw: continue
            sa = [norm(toks[i][2]) for i in idx]; sb = [norm(w) for w, _ in vw]
            for blk in difflib.SequenceMatcher(None, sa, sb, autojunk=False).get_matching_blocks():
                for k in range(blk.size):
                    r = vw[blk.b + k][1]; tot += 1
                    if not r: continue
                    e = entry(r)
                    if e:
                        lem, aroot = d['v'][d['i'][str(pi)][idx[blk.a + k]]][:2]
                        mine = (rootmap.get(f'{aroot}|{lem}') or rootmap.get(aroot) or [None, None])[0]
                        if mine != e[0]: e = e + [1]   # the analyser read another word: its gloss is not this word's
                        q.setdefault(str(pi), {})[str(idx[blk.a + k])] = e; hit += 1
    if q: d['q'] = q
    else: d.pop('q', None)
    json.dump(d, open(fn, 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'{tot} quoted words matched to their āya; {hit} given a corpus root')
