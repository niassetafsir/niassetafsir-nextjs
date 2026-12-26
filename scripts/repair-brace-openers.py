"""Finish the misread-bracket repair that repair-quotation-brackets.py --convert began.

That script converts `{X)` spans it can vouch for. What it leaves are openers the
scan misread as `{` and whose closer it dropped or also misread. Rules, in order:

0. `{(` with only space between: the scan printed one opener twice. → `(`.
A. `{X}` with no bracket inside: both glyphs are misread; the pair is the span.
   → `(X)`. (Lesson 7 is excluded: there `{ }` came from AK's verified document.)
V. Otherwise the quotation is the run of fully vowelled words after the `{`.
   The citation repair writes each lemma in vowelled Warsh; the compiler's gloss
   that follows is unvowelled (`{وَأَنتُمْ تَتْلُونَ اَ۬لْكِتَٰبَۖ التوراة` — the gloss
   is التوراة). So the closer goes after the last vowelled word: → `(وَأَنتُمْ …ۖ) التوراة`.
   If that run runs straight into a `)`, the `)` is its closer and only the `{`
   changes. If a `(` or `«` comes first, the closer goes before it.
C. A `{` with no vowelled word after it: → `(` only where the next paren in the
   paragraph is `(` or there is none, so it cannot pair with a stray `)`.
   Otherwise it is left for a reader.

Dry run by default; --write applies; --show prints every change. Re-run the citation
pipeline afterwards."""
import json, glob, re, sys
WRITE, SHOW = '--write' in sys.argv, '--show' in sys.argv
A = re.compile(r'\{([^(){}«»\n]{1,400})\}')
# Vowels and the Warsh orthography's own marks (tanwīn ࣰ ࣱ ࣲ, ۥ, ٰ, ۪, ۬, pause signs).
MARK = re.compile('[\u064b-\u0652\u0670\u06d6-\u06ed\u08f0-\u08ff]')
LETTER = re.compile('[\u0621-\u064a\u0671\u06d2\u06cc]')

def vowelled(w):
    letters = len(LETTER.findall(w)); marks = len(MARK.findall(w))
    return marks >= 1 and (letters <= 2 or marks * 3 >= letters)

def fix_para(p, n, lesson):
    p, k = re.subn(r'\{\s*(?=\()', '', p); n['dup'] += k     # `{(`: one opener printed twice
    p, k = A.subn(r'(\1)', p); n['A'] += k
    while True:
        i = p.find('{')
        if i < 0: return p
        rest = p[i + 1:]
        stop = re.search(r'[(){}«»]', rest)
        seg = rest[:stop.start()] if stop else rest
        words = list(re.finditer(r'\S+', seg))
        last = None
        for w in words:
            if vowelled(w.group(0)): last = w
            elif last is not None: break
            elif not re.fullmatch(r'[\d٠-٩.،,:\-]+', w.group(0)): break
        if last is not None:
            end = i + 1 + last.end()
            reaches = last is words[-1] and stop is not None and stop.group(0) == ')' and not rest[last.end():stop.start()].strip()
            new = '(' + p[i + 1:end] + ('' if reaches else ')')
            n['V'] += 1
        else:
            nxt = re.search(r'[()]', rest)
            if nxt is None or nxt.group(0) == '(': new = '('; end = i + 1; n['C'] += 1
            else: new = '\x00'; end = i + 1; n['left'] += 1
        if SHOW and new != '\x00': print(lesson, '|', p[max(0, i - 20):end + 30].replace('\n', ' '), '\n   →', (new + p[end:end + 30]).replace('\n', ' '))
        p = p[:i] + new + p[end:]
    return p

n = {'dup': 0, 'A': 0, 'V': 0, 'C': 0, 'left': 0}
for f in sorted(glob.glob('src/data/lessons/*.json')):
    raw = open(f).read(); d = json.loads(raw)
    if not isinstance(d, dict) or d.get('id') == 7 or not isinstance(d.get('arabicBody'), str): continue
    body = '\n'.join(fix_para(p, n, d['id']) for p in d['arabicBody'].split('\n')).replace('\x00', '{')
    if body != d['arabicBody'] and WRITE:
        d['arabicBody'] = body
        json.dump(d, open(f, 'w'), ensure_ascii=False, indent=2 if raw.startswith('{\n  ') else None)
print(n, '(written)' if WRITE else '(dry run)')
