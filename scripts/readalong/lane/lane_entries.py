"""Write public/data/lane/<root>.json: each root's entry in Lane's Arabic-English Lexicon,
as reading text, for the word card's folded "Lane's Lexicon" section.
Usage: python3 lane_entries.py <laneslexicon/xml checkout> <site root>

Lane (1863–93) is out of copyright; the TEI is Perseus', corrected by the
laneslexicon project. The XML writes Arabic in a Buckwalter-style transliteration;
it is turned back into Arabic script here. Lane's source lists — "(S, Msb, K, TA)" —
are dropped as noise for a learner; everything else is kept, in Lane's order, capped at
12,000 characters with the full length recorded, as the Lisān files are.
Only roots the site's word cards can show are written (public/data/rootmap.json)."""
import re, json, glob, sys, html, os
XML, SITE = sys.argv[1], sys.argv[2]

V = {'a': '\u064e', 'u': '\u064f', 'i': '\u0650', 'o': '\u0652', '~': '\u0651', 'N': '\u064c', 'F': '\u064b',
     'K': '\u064d', '`': '\u0670'}
C = {'b': 'ب', 't': 'ت', 'v': 'ث', 'j': 'ج', 'H': 'ح', 'x': 'خ', 'd': 'د', '*': 'ذ', 'r': 'ر', 'z': 'ز', 's': 'س',
     '$': 'ش', 'S': 'ص', 'D': 'ض', 'T': 'ط', 'Z': 'ظ', 'E': 'ع', 'g': 'غ', 'f': 'ف', 'q': 'ق', 'k': 'ك', 'l': 'ل',
     'm': 'م', 'n': 'ن', 'h': 'ه', 'w': 'و', 'y': 'ي', 'Y': 'ى', 'p': 'ة', 'A': 'ا', "'": 'ء', '{': 'ٱ'}
def arabic(t):
    t = t.replace('A_', 'إ').replace('A^', 'أ').replace('A=', 'آ').replace('w^', 'ؤ').replace('y^', 'ئ').replace('Y^', 'ئ')
    t = re.sub(r'[0-9@=^_\\]', '', t)
    return ''.join(V.get(c) or C.get(c) or c for c in t)

SRC = re.compile(r'\((?:\s*(?:[A-Z][A-Za-z\-\']*\.?|&c\.?|\*|and|in art\.|TA|K)\s*[,;:]?\s*)+\)')
def entry_text(body):
    body = re.sub(r'<itype>.*?</itype>|<orth[^>]*>\*</orth>', '', body, flags=re.S)
    body = re.sub(r'\s+', ' ', body)
    t = re.sub(r'<(foreign|orth)[^>]*>(.*?)</\1>', lambda m: ' ' + arabic(html.unescape(re.sub('<[^>]+>', '', m.group(2)))) + ' ', body, flags=re.S)
    t = re.sub(r'</entryFree>', '\n\n', t)
    t = re.sub(r'<[^>]+>', '', t)
    t = html.unescape(t)
    t = SRC.sub('', t)
    t = re.sub(r'―?\s*-[A-Za-z]?\d+-', '\n', t)    # Lane's section marks: "― -b2-", "-A2-"
    t = re.sub(r'[ \t]+', ' ', t); t = re.sub(r' *\n *', '\n', t); t = re.sub(r'\n{3,}', '\n\n', t)
    t = re.sub(r'\s+([,.;:])', r'\1', t).replace(',,', ',')
    return t.strip()

rm = json.load(open(f'{SITE}/public/data/rootmap.json'))
# Lane's spellings of a root: the same keys() the root senses use.
_src = open(os.path.join(os.path.dirname(__file__), '..', 'build_rootgloss.py')).read()
exec(_src[_src.index('BW = '):_src.index('def clean')])

divs = {}
for f in sorted(glob.glob(XML + '/*.xml')):
    s = open(f, encoding='utf8').read()
    for m in re.finditer(r'<div2 n="([^"]+)" type="root".*?(?=<div2 |\Z)', s, re.S):
        for k in re.split(r'\s+and\s+|\s+|,', html.unescape(m.group(1)).replace('&c.', '')):
            k = re.sub(r'(?<=\^)[aiu]$', '', k)
            # A root can stand under a short cross-reference div ("qwE qwf qwl qwm qwY":
            # see …) as well as its own entry: keep the longest.
            if k.strip('.') and len(m.group(0)) > len(divs.get(k, '')): divs[k] = m.group(0)
out_dir = f'{SITE}/public/data/lane'; os.makedirs(out_dir, exist_ok=True)
roots = {r for v in rm.values() for r in v if r}
n = size = 0
for r in sorted(roots):
    k = next((k for k in keys(r) if k in divs), None)
    if not k: continue
    body = divs[k]; body = body[body.find('</head>') + 7:] if '</head>' in body else body
    text = entry_text(body)
    if len(text) < 20: continue
    full = len(text)
    if full > 12000: text = text[:text.rfind(' ', 0, 12000)]
    json.dump({'root': r, 'lane': k, 'text': text, 'full': full}, open(f'{out_dir}/{r}.json', 'w'), ensure_ascii=False)
    n += 1; size += len(text.encode())
print(n, 'roots written,', size // 1024 // 1024, 'MB')
