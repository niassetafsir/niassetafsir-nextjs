#!/usr/bin/env python3
"""AK's rule: no semicolons, and no long dashes, in the English (Lessons 1-18).

Semicolon
  - before and / but / or / so / nor / yet / for / then / that is  -> comma
  - inside a Qurʾānic lemma « … »                                   -> comma
  - otherwise                                                      -> full stop,
    next word capitalised
Long dash (Lesson 18 sets its glosses between dashes; the other lessons use
commas: «lemma», gloss, «lemma»)
  - after . , : ! ? or at the head of a paragraph                  -> dropped
  - otherwise                                                      -> comma

Entities (&#x27; etc.) are masked first so their own ';' is never touched.
Dry run by default; --write applies.
"""
import json, re, sys, os

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WRITE = '--write' in sys.argv
ENT = re.compile(r'&(?:#x?[0-9a-fA-F]+|[a-zA-Z]+);')
COMMA_NEXT = re.compile(r'(?:and|but|or|so|nor|yet|for|then|that is|i\.e\.)\b')
SKIP = re.compile(r'(?:\s|<[^>]+>|[«⟨\[(\'"‘“])*')


def cap_next(s, i):
    m = SKIP.match(s, i)
    j = m.end()
    if j < len(s) and s[j].isalpha() and s[j].islower():
        s = s[:j] + s[j].upper() + s[j + 1:]
    return s


def fix_para(p):
    ents = []
    p = ENT.sub(lambda m: ents.append(m.group()) or f'\x00{len(ents)-1}\x00', p)
    # dashes
    p = re.sub(r'(<p[^>]*>\s*(?:<[^>]+>\s*)*)—\s*', r'\1', p)
    p = re.sub(r'([.,:!?…])((?:\s|<[^>]+>)*)\s*—\s*', lambda m: m.group(1) + m.group(2) + ' ', p)
    p = re.sub(r'\s*—\s*', ', ', p)
    # semicolons, left to right
    out, i = '', 0
    while True:
        k = p.find(';', i)
        if k < 0:
            out += p[i:]
            break
        before = out + p[i:k]
        depth = before.count('«') - before.count('»')
        rest = p[k + 1:]
        nxt = SKIP.match(rest).end()
        if depth > 0 or COMMA_NEXT.match(rest, nxt):
            out = before.rstrip() + ','
            i = k + 1
        else:
            out = before.rstrip() + '.'
            p = p[:k + 1] + cap_next(rest, 0)
            i = k + 1
    p = out
    p = re.sub(r',(\s*(?:<[^>]+>\s*)*)([.,:!?])', r'\1\2', p)
    p = re.sub(r'([.:!?])(\s*(?:<[^>]+>\s*)*),', r'\1\2', p)
    p = re.sub(r' {2,}', ' ', p)
    return re.sub(r'\x00(\d+)\x00', lambda m: ents[int(m.group(1))], p)


tot = [0, 0]
for L in range(1, 19):
    fn = os.path.join(REPO, f'src/data/lessons/{L:02d}.json')
    raw = open(fn).read()
    d = json.loads(raw)
    t = d.get('englishText') or ''
    if not t:
        continue
    masked = ENT.sub('', re.sub(r'<[^>]+>', '', t))
    n0 = (masked.count(';'), t.count('—'))
    new = re.sub(r'<p[^>]*>.*?</p>', lambda m: fix_para(m.group()), t, flags=re.S)
    if '<p' not in t:
        new = fix_para(t)
    m2 = ENT.sub('', re.sub(r'<[^>]+>', '', new))
    left = (m2.count(';'), new.count('—'))
    tot[0] += n0[0]; tot[1] += n0[1]
    print(f'L{L}: ; {n0[0]}->{left[0]}  — {n0[1]}->{left[1]}')
    if WRITE and new != t:
        d['englishText'] = new
        json.dump(d, open(fn, 'w'), ensure_ascii=False,
                  indent=2 if raw.startswith('{\n  ') else None)
print('total', tot, 'written' if WRITE else 'dry run')
