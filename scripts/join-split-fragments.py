"""Rejoin words the import split onto paragraphs of their own, and drop two stray
running heads and a lone full stop.

Each case was read. A short paragraph that ends its predecessor's sentence
("…يتبرأ بعضكم" / "من بعض.") is joined to it; one that also begins the next
sentence ("…الأكابر يكونون" / "مجرمين" / "أعداء أولياء الله…") joins both. The
two lines reading الختم sit mid-sentence in Lesson 56 ("وفيهم من" / الختم /
"حبسوا") — page furniture — and go. Section headings (سورة طه, سورة ص), the
poem's introduction (أقول :) and bare footnote markers ([1]) stay.

Paragraph indices are the read-along ones (blank, poem and basmala lines left out).
Joining paragraph j to j-1 moves every later paragraph down one, so the read-along
word data (public/readalong/<id>.json: t, i, q) and the recording's paragraph
starts (src/data/audioTimings.json) are re-keyed here in the same step. Afterwards
re-run the citation pipeline and scripts/reanchor-term-concordance.js.

Ops: ('up', j, text) joins paragraph j onto j-1; ('down', j, text) joins j+1 onto j;
('drop', j, text) deletes j and joins j+1 onto j-1. `text` must equal the paragraph,
or the script stops.

Lessons 12 and 17 keep their splits on purpose: the translator's English pairs a
paragraph with each fragment (translation-drafts/lessons-10-17-english.json), and
the bilingual alignment follows that pairing. Join them only together with it."""
import json, re, os, sys
R = os.path.join(os.path.dirname(__file__), '..')
POEM = re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM = re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
OPS = {
    2: [('up', 2, 'من بعض.')],
    6: [('up', 27, 'السرية.')],
    8: [('up', 14, 'الجنة.')],
    19: [('up', 5, 'للنفس.')],
    27: [('up', 61, 'الشام')],
    28: [('drop1', 35, '.')],
    45: [('up', 7, 'الحق؟')],
    47: [('down', 37, 'نزلت في')],
    50: [('up', 25, 'الجراح'), ('down', 24, None)],
    51: [('up', 70, 'عِلْمَا'), ('up', 28, 'العظيم.')],
    56: [('drop', 41, 'الختم'), ('drop', 34, 'الختم')],
}
WRITE = '--write' in sys.argv
timings = json.load(open(f'{R}/src/data/audioTimings.json'))

def rekey(dct, j, into=None, offset=0, q=False):
    """{para: v} with paragraph j removed and later keys moved down one; j's value
    appended to `into` (an earlier paragraph) when given — word lists concatenated,
    q's word keys offset by the words already in `into`."""
    out = {str(int(k) - 1 if int(k) > j else int(k)): v for k, v in dct.items() if int(k) != j}
    if into is not None and str(j) in dct:
        t = str(into)
        out[t] = {**out.get(t, {}), **{str(int(w) + offset): x for w, x in dct[str(j)].items()}} if q else out.get(t, []) + dct[str(j)]
    return out

for L, ops in OPS.items():
    fn = f'{R}/src/data/lessons/{L:02d}.json'; raw = open(fn).read(); d = json.loads(raw)
    lines = d['arabicBody'].split('\n')
    def paras():
        return [n for n, l in enumerate(lines) if l.strip() and not (POEM.match(l.strip()) or BASM.match(l.strip()))]
    ra_fn = f'{R}/public/readalong/{L}.json'
    ra = json.load(open(ra_fn)) if os.path.exists(ra_fn) else None
    tm = timings.get(str(L), {}).get('starts')
    def ntok(j):
        return len(ra['i'].get(str(j), [])) if ra else 0
    def join(j):          # paragraph j onto j-1
        P = paras(); a, b = P[j - 1], P[j]
        if ra:
            off = len(ra['i'].get(str(j - 1), []))
            if str(j) in ra['t'] or str(j - 1) in ra['t']:   # keep one time per word
                ra['t'].setdefault(str(j - 1), [None] * off)
                ra['t'].setdefault(str(j), [None] * len(ra['i'].get(str(j), [])))
            ra['t'] = rekey(ra['t'], j, j - 1); ra['i'] = rekey(ra['i'], j, j - 1)
            if 'q' in ra: ra['q'] = rekey(ra['q'], j, j - 1, off, q=True)
        if tm is not None: timings[str(L)]['starts'] = rekey(tm_now(), j)
        lines[a] = lines[a].rstrip() + ' ' + lines[b].strip()
        del lines[a + 1:b + 1]
    def drop(j):
        P = paras(); b = P[j]
        if ra:
            ra['t'] = rekey(ra['t'], j); ra['i'] = rekey(ra['i'], j)
            if 'q' in ra: ra['q'] = rekey(ra['q'], j)
        if tm is not None: timings[str(L)]['starts'] = rekey(tm_now(), j)
        del lines[b]
    def tm_now(): return timings[str(L)]['starts']
    for op, j, text in ops:
        P = paras()
        if text is not None and lines[P[j]].strip() != text:
            sys.exit(f'L{L} ¶{j}: expected {text!r}, found {lines[P[j]].strip()[:40]!r}')
        if op == 'up': join(j)
        elif op == 'down': join(j + 1)
        elif op == 'drop1': drop(j)
        elif op == 'drop': drop(j); join(j)
    print(f'L{L}: {len(ops)} op(s)')
    if WRITE:
        d['arabicBody'] = '\n'.join(lines)
        json.dump(d, open(fn, 'w'), ensure_ascii=False, indent=2 if raw.startswith('{\n  ') else None)
        if ra: json.dump(ra, open(ra_fn, 'w'), ensure_ascii=False, separators=(',', ':'))
if WRITE: json.dump(timings, open(f'{R}/src/data/audioTimings.json', 'w'), ensure_ascii=False, indent=2)
print('written' if WRITE else 'dry run')
