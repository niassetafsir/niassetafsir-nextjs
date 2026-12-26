"""Last stray delimiters in the Arabic bodies, after repair-brace-openers.py.

- `()` with nothing inside: an empty pair the scan left. It holds no text, and the
  citation regex needs two characters inside a span, so dropping it moves nothing.
- `*` (the scan's fourth misread glyph) and a lone `}` (a misread `)`): where the
  paragraph has an unclosed `(` before it, it is that span's closer → `)`;
  otherwise it closes nothing and is dropped. Lesson 7 keeps its `{ }`, which came
  from AK's verified document.
Dry run by default; --write applies. Re-run the citation pipeline afterwards."""
import json, glob, re, sys
WRITE = '--write' in sys.argv
n = {'empty': 0, 'closer': 0, 'dropped': 0}
def fix(p, lesson):
    p, k = re.subn(r'\(\s*\)', '', p); n['empty'] += k
    out = []
    depth = 0
    for ch in p:
        if ch == '(': depth += 1
        elif ch == ')': depth = max(0, depth - 1)
        elif ch == '*' or (ch == '}' and lesson != 7):
            if depth > 0: ch = ')'; depth -= 1; n['closer'] += 1
            else: n['dropped'] += 1; continue
        out.append(ch)
    return ''.join(out)
for f in sorted(glob.glob('src/data/lessons/*.json')):
    raw = open(f).read(); d = json.loads(raw)
    if not isinstance(d, dict) or not isinstance(d.get('arabicBody'), str): continue
    body = '\n'.join(fix(p, d['id']) for p in d['arabicBody'].split('\n'))
    if body != d['arabicBody'] and WRITE:
        d['arabicBody'] = body
        json.dump(d, open(f, 'w'), ensure_ascii=False, indent=2 if raw.startswith('{\n  ') else None)
print(n, 'written' if WRITE else 'dry run')
