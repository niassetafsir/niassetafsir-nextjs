"""Fill the gaps in the re-keyed English. ops/*.json: [L, j, op, anchor, text]
op: replace (anchor -> text) | prepend (text + en) | append (en + text) | whole (en = text)."""
import json, re, glob, sys
OUT = '/home/claude/rekey/out'
def rx(a): return re.compile(r'\s*'.join(re.escape(w) for w in a.split()))
ops = []
for f in sorted(glob.glob('/home/claude/rekey/fill/ops/*.json')): ops += json.load(open(f))
cache = {}
for L, j, op, anchor, text in ops:
    if L not in cache: cache[L] = json.load(open(f'{OUT}/lesson-{L:02d}-draft.json'))
    p = cache[L]['paragraphs'][j]
    if op == 'carried':
        p['status'] = 'English carried in ' + text; continue
    en = p['en'] or ''
    assert ';' not in text and '—' not in text, (L, j, 'house rule')
    if op == 'replace':
        hits = rx(anchor).findall(en)
        if len(hits) != 1: sys.exit(f'L{L} ¶{j}: anchor found {len(hits)}x: {anchor[:60]}')
        en = rx(anchor).sub(lambda m: text, en, count=1)
    elif op == 'prepend': en = text.rstrip() + ' ' + en.lstrip()
    elif op == 'append': en = en.rstrip() + ' ' + text.lstrip()
    elif op == 'whole': en = text
    elif op == 'carried':
        p['status'] = 'English carried in ' + text; continue
    p['en'] = en; p.setdefault('filled', []).append('2026-12-26 ' + op)
    p.pop('status', None)
for L, d in cache.items():
    json.dump(d, open(f'{OUT}/lesson-{L:02d}-draft.json', 'w'), ensure_ascii=False, indent=1)
print(len(ops), 'ops applied to', len(cache), 'lessons')
