"""Write public/data/rootmap.json: for each root (and root|lemma where the word's own
spelling settles a weak letter) the matching file in public/data/lex (al-Mufradāt,
Qurʾānic roots) and public/data/lisan (Lisān al-ʿArab). camel-tools writes every weak
letter or hamza as ء, so ك ء ن could be كون or كين; the lemma decides when it shows the
letter (دِين → دين, not دون; بَدَأ → بدأ), else the Qurʾānic corpus's commoner root does.
With LISAN=/path/to/lisan_raw.json (the OpenITI text split by headword) it also writes
any public/data/lisan/<root>.json still missing. Names with no Qurʾānic root get none:
Ibn Manẓūr's entry under the letters of مُوسَى is not about Moses."""
import json, os, glob, itertools, collections, re
R = os.environ.get('REPO', os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
H = str.maketrans({'أ': 'ء', 'إ': 'ء', 'آ': 'ء', 'ؤ': 'ء', 'ئ': 'ء', 'ا': 'ء', 'ى': 'ي'})
D = re.compile(r'[\u064B-\u065F\u0670\u0640ّ]')
raw = json.load(open(os.environ['LISAN'])) if os.environ.get('LISAN') else None
liskeys = set(raw) if raw else {x[:-5] for x in os.listdir(f'{R}/public/data/lisan')}
nl = collections.defaultdict(list)
for k in liskeys: nl[k.translate(H)].append(k)
lex = {}
for x in os.listdir(f'{R}/public/data/lex'):
    try: lex[x[:-5]] = json.load(open(f'{R}/public/data/lex/{x}')).get('freq', 0)
    except Exception: pass
nlex = collections.defaultdict(list)
for k, f in lex.items(): nlex[k.translate(H)].append((f, k))
def lis_for(Rt, cands):
    if Rt:
        v = [Rt] + ([Rt[:-1] + x for x in 'اىيو'] if Rt[-1] in 'وي' else [])
        for x in v:
            if x in liskeys: return x
        key = Rt.translate(H)
        if nl.get(key): return nl[key][0]
        return None
    for c in cands:
        if nl.get(c.translate(H)): return nl[c.translate(H)][0]
    return None
def skel(lem):
    s = D.sub('', lem).replace('ٱ', 'ا')
    return re.sub(r'^ال', '', s)
# Words whose root their letters cannot show, as the lexicons file them.
IRREG = {'ماء': 'موه', 'مِياه': 'موه', 'فَم': 'فوه', 'فُو': 'فوه', 'شَفَة': 'شفه', 'ٱِبْن': 'بني', 'اِبْن': 'بني', 'اِبْنَة': 'بني',
         'بِنْت': 'بني', 'بَنُون': 'بني', 'بَنِي': 'بني', 'أَخ': 'أخو', 'أُخْت': 'أخو', 'أَب': 'أبو', 'أَبُو': 'أبو', 'أَبِي': 'أبو',
         'شاة': 'شوه', 'اِمْرَأَة': 'مرأ', 'اِمْرُؤ': 'مرأ', 'ناس': 'نوس'}
pairs = collections.Counter()
for f in glob.glob(f'{R}/public/readalong/*.json'):
    for lem, root, pos, gl in json.load(open(f))['v']: pairs[(root, lem, pos)] += 1
out = {}
def resolve(root, lem):
    letters = root.split() if ' ' in root else list(root.replace('ّ', ''))
    if len(letters) < 3 or not all(len(c) == 1 and 'ء' <= c <= 'ي' for c in letters): return None
    opts = [['ء', 'و', 'ي'] if c == 'ء' else [c] for c in letters]
    cands = [''.join(p) for p in itertools.product(*opts)]
    sk = skel(lem) if lem else ''
    HAM = 'أإآؤئء'
    def fits(c):  # the candidate's letters appear in order in the word, its weak letter or hamza as written
        it = iter(sk.translate(H))
        if not all(ch in it for ch in c.translate(H)): return False
        return all((ch in sk) if ch in 'وي' else any(h in sk for h in HAM) for ch, o in zip(c, letters) if o == 'ء')
    pref = [c for c in cands if sk and fits(c)]
    pool = pref or cands
    best = max([max(nlex.get(c.translate(H), [(0, None)])) for c in pool])
    if pref and not best[1]:  # the word shows the letter but al-Mufradāt has no such root
        pool = cands; best = max([max(nlex.get(c.translate(H), [(0, None)])) for c in pool])
    Rt = best[1]
    if not Rt and pref: Rt = None; ls = lis_for(None, pref)
    else: ls = lis_for(Rt, pool)
    return [Rt, ls]
for (root, lem, pos), n in pairs.items():
    if not root or root == 'O': continue
    if 'لله' in root.replace('ّ', ''): out[root] = ['أله', 'أله']; continue
    if lem in IRREG:
        k = IRREG[lem]; out[f'{root}|{lem}'] = [k if k in lex else None, lis_for(k, [k])]; continue
    r = resolve(root, lem)
    if not r or (not r[0] and not r[1]): continue
    if pos == 'proper noun' and not r[0]:
        out[f'{root}|{lem}'] = [None, None]; continue
    base = out.get(root)
    if base is None:
        out[root] = resolve(root, '') or r
        base = out[root]
    if r != base: out[f'{root}|{lem}'] = r
if raw:
    CAP = 12000
    for _, ls in out.values():
        if not ls or os.path.exists(f'{R}/public/data/lisan/{ls}.json'): continue
        t = re.sub(r'\s{2,}', ' ', re.sub(r'\s*\*\s*', ' ', ' ‖ '.join(raw[ls]))); full = len(t)
        if full > CAP:
            cut = t.rfind('.', 0, CAP); t = t[:cut + 1 if cut > CAP * 0.8 else CAP]
        json.dump({'root': ls, 'text': t, 'full': full}, open(f'{R}/public/data/lisan/{ls}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(out, open(f'{R}/public/data/rootmap.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'keys,', sum('|' in k for k in out), 'settled by the word itself')
