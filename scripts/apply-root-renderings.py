#!/usr/bin/env python3
"""AK's renderings, chosen 26 Dec 2026 by the Arabic root (Lisān, al-Mufradāt) and the
English word's own etymology, applied to the published English of all 56 lessons.

Each rule fires only in an English paragraph whose Arabic paragraph has the root, so a
"servant" who is a khādim, a "verse" of poetry, or a "soul" that is rūḥ is left alone.

  ʿabd (ʿ-b-d)       servant → slave
  wujūd (w-j-d)      existence, exist → finding, be found      (wajada: he found)
  dhāt               Essence → Entity
  al-ghanī           the Self-Sufficient → the Unneeding
  kunh               innermost reality → full extent
  taqwā (w-q-y)      godfearing, piety → wariness             (wary, ward: PIE *wer- "watch out for")
  khalīfa (kh-l-f)   deputy, successor, caliph → vicegerent   (vicem gerens, "carrying the place")
  nafs               soul → self       (where the Arabic has nafs and not rūḥ)
  rūḥ (r-w-ḥ)        soul → spirit     (spiritus, breath; where the Arabic has rūḥ and not nafs)
  fanāʾ (f-n-y)      annihilation → passing away              (annihilate = reduce to nothing)
  iḥsān (ḥ-s-n)      excellence → beautiful-doing             (excellence = towering above)
  muʿjiza (ʿ-j-z)    miracle → inimitable sign
  karāma (k-r-m)     saintly wonder → honouring
  āya                verse → āyah, verses → āyāt              (not where the Arabic is poetry)

The Arabic follows in parentheses at the term's first occurrence in each lesson.
Dry run by default; --write applies.
"""
import json, re, sys, os, html, collections

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WRITE = '--write' in sys.argv
AL = json.load(open(f'{REPO}/src/data/bilingualAlignment.json'))
POEM = re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM = re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
DI = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640]')
def bare(s): return re.sub('[أإآٱ]', 'ا', DI.sub('', s))

def C(word, rep):
    """case-keeping whole-word substitution"""
    def f(m):
        w = m.group(0)
        return rep[0].upper() + rep[1:] if w[0].isupper() else rep
    return (re.compile(r'\b' + word + r'\b', re.I), f)

RULES = [  # (key, arabic test, exclude test, [(regex, repl)], gloss term, gloss trigger regex)
 ('ʿabd', r'عبد|عباد|عبيد|عبودي', r'خادم|خدم|خدا', [
     C('servants', 'slaves'), C('servant', 'slave'), C('servanthood', 'slavehood'), C('servitude', 'slavehood')], None, None),
 ('wujūd', r'وجود|موجود|يوجد|اوجد|ايجاد|الوجود', None, [
     (re.compile(r'\bcame into existence\b'), 'came to be found'), (re.compile(r'\bcome into existence\b'), 'come to be found'),
     (re.compile(r'\bcoming into existence\b'), 'coming to be found'), (re.compile(r'\binto existence\b'), 'into finding'),
     (re.compile(r'\b(does|did|do) not exist\b'), lambda m: {'does': 'is', 'did': 'was', 'do': 'are'}[m.group(1)] + ' not found'),
     (re.compile(r'\bto exist\b'), 'to be found'), (re.compile(r'\bexists\b'), 'is found'), (re.compile(r'\bexisted\b'), 'was found'),
     (re.compile(r'\bexisting\b'), 'found'), (re.compile(r'\bexistents\b'), 'found things'), (re.compile(r'\bexistent\b'), 'found'),
     C('non-existence', 'non-finding'), C('nonexistence', 'non-finding'), C('existence', 'finding'), (re.compile(r'\bexist\b'), 'are found')],
  'finding (wujūd)', r'\bfinding\b'),
 ('dhāt', r'ذات', None, [(re.compile(r'\bEssence\b'), 'Entity'), (re.compile(r'\bessences\b'), 'entities'), (re.compile(r'\bessence\b'), 'entity')],
  'Entity (dhāt)', r'\bEntity\b'),
 ('ghanī', r'غني|الغني|غنى', None, [(re.compile(r'\bthe Self-Sufficient\b'), 'the Unneeding'), (re.compile(r'\bSelf-Sufficient\b'), 'Unneeding'),
                                   (re.compile(r'\bself-sufficient\b'), 'unneeding'), (re.compile(r'\bself-sufficiency\b'), 'unneedingness')],
  'the Unneeding (al-Ghanī)', r'\bUnneeding\b'),
 ('kunh', r'كنه', None, [(re.compile(r'\binnermost reality\b'), 'full extent')], 'full extent (kunh)', r'\bfull extent\b'),
 ('taqwā', r'تقوى|التقوى|اتق|يتق|تتق|نتق|متق|المتقين|المتقون', None, [
     (re.compile(r'\b[Gg]odfearing of\b'), lambda m: ('W' if m.group(0)[0] == 'G' else 'w') + 'ariness of'),
     (re.compile(r'\bthe godfearing\b'), 'the wary'), (re.compile(r'\bGodfearing\b'), 'Wariness'), (re.compile(r'\bgodfearing\b'), 'wariness'),
     (re.compile(r'\bpiety\b'), 'wariness'), (re.compile(r'\bPiety\b'), 'Wariness'), (re.compile(r'\bpious\b'), 'wary')],
  'wariness (taqwā)', r'\bwariness\b'),
 ('khalīfa', r'خليف|خلائف|خلافه|خلافة|استخلف|يستخلف', None, [
     C('deputies', 'vicegerents'), C('deputy', 'vicegerent'), C('successors', 'vicegerents'), C('successor', 'vicegerent'),
     C('caliphs', 'vicegerents'), C('caliphate', 'vicegerency'), C('caliph', 'vicegerent'), C('deputyship', 'vicegerency')],
  'vicegerent (khalīfa)', r'\bvicegeren(?:t|ts|cy)\b'),
 ('nafs', r'نفس|انفس|نفوس', r'روح|ارواح', [C('souls', 'selves'), C('soul', 'self')], 'self (nafs)', r'\bself\b'),
 ('rūḥ', r'روح|ارواح', r'نفس|انفس|نفوس', [C('souls', 'spirits'), C('soul', 'spirit')], None, None),
 ('fanāʾ', r'فناء|الفناء|فني|يفنى|فان|يفنون|فنيت', None, [
     C('annihilation', 'passing away'), C('annihilated', 'passed away'), C('annihilates', 'passes away'),
     C('annihilating', 'passing away'), C('annihilate', 'pass away')], 'passing away (fanāʾ)', r'\bpass(?:ing|es|ed)? away\b'),
 ('iḥsān', r'احسان|الاحسان', None, [C('excellence', 'beautiful-doing')], 'beautiful-doing (iḥsān)', r'\bbeautiful-doing\b'),
 ('muʿjiza', r'معجز', None, [C('miracles', 'inimitable signs'), C('miracle', 'inimitable sign')], 'inimitable sign (muʿjiza)', r'\binimitable signs?\b'),
 ('karāma', None, None, [(re.compile(r'\bsaintly (?:wonders|miracles)\b'), 'honourings'), (re.compile(r'\bsaintly (?:wonder|miracle)\b'), 'honouring'),
                         (re.compile(r'\bkarāma\b'), 'karāmah'), (re.compile(r'\bwalāya\b'), 'walāyah')], None, None),
 ('āya', None, r'بيت|ابيات|البيت|شعر|قصيد|نظم', [
     (re.compile(r'\bVerses\b'), 'Āyāt'), (re.compile(r'\bverses\b'), 'āyāt'), (re.compile(r'\bVerse\b'), 'Āyah'), (re.compile(r'\bverse\b'), 'āyah'),
     (re.compile(r'\ba āyah\b'), 'an āyah'), (re.compile(r'\bA āyah\b'), 'An āyah')], None, None),
]

def text_parts(h):
    """split html into (is_text, chunk) so tags and entities are never touched"""
    return [(not re.match(r'<|&', p), p) for p in re.split(r'(<[^>]+>|&[#\w]+;)', h) if p]

def apply_rules(h, ar, counts):
    parts = text_parts(h)
    for key, arx, ex, subs, _, _ in RULES:
        if arx and not re.search(arx, ar): continue
        if ex and re.search(ex, ar): continue
        for k, (t, p) in enumerate(parts):
            if not t: continue
            for rx, rep in subs:
                p, n = rx.subn(rep, p)
                if n: counts[key] += n
            parts[k] = (t, p)
    return ''.join(p for _, p in parts)

def add_gloss(h, ar, glossed, counts):
    for key, arx, ex, subs, gloss, trig in RULES:
        if not gloss or key in glossed: continue
        if arx and not re.search(arx, ar): continue
        if ex and re.search(ex, ar): continue
        m = re.search(trig, h)
        if not m: continue
        # never inside a tag, never where a parenthesis already follows, never inside a Qurʾānic lemma
        before = h[:m.start()]
        if before.count('<') != before.count('>'): continue
        if before.count('«') > before.count('»'): continue
        if re.match(r'\s*\(', h[m.end():]): glossed.add(key); continue
        term = gloss[gloss.index('('):]
        h = h[:m.end()] + ' ' + term + h[m.end():]
        glossed.add(key); counts['gloss ' + key] += 1
    return h

tot = collections.Counter()
for L in range(1, 57):
    fn = f'{REPO}/src/data/lessons/{L:02d}.json'
    raw = open(fn).read(); les = json.loads(raw)
    t = les.get('englishText') or ''
    if not t or str(L) not in AL: continue
    ar = [l for l in les['arabicBody'].split('\n') if l.strip() and not (POEM.match(l.strip()) or BASM.match(l.strip()))]
    chunks = re.split(r'(?=<p[^>]*>)', t)
    idx = [k for k, m in enumerate(chunks) if re.match(r'<p[^>]*\bclass="[^"]*\ben-para', m) and re.sub(r'<[^>]+>', '', m).strip()]
    en2ar = {}
    for b in AL[str(L)]['blocks']:
        for j in b['englishIndices']: en2ar[j] = b['arabicIndices']
    counts = collections.Counter(); glossed = set()
    for j, k in enumerate(idx):
        a = bare(' '.join(ar[i] for i in en2ar.get(j, []) if i < len(ar)))
        new = apply_rules(chunks[k], a, counts)
        new = add_gloss(new, a, glossed, counts)
        chunks[k] = new
    new = ''.join(chunks)
    tot.update(counts)
    if counts: print(f'L{L}:', dict(counts))
    if WRITE and new != t:
        les['englishText'] = new
        json.dump(les, open(fn, 'w'), ensure_ascii=False, indent=2 if raw.startswith('{\n  ') else None)
print('TOTAL', dict(tot), 'written' if WRITE else '(dry run)')
