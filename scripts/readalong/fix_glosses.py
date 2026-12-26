"""Correct the analyser on frequent words it reads wrongly in this text, in every
public/readalong/L.json. camel-tools picks the wrong reading of an unvowelled word
(بعض as بِ + عَضّ "biting", أبدا as the verb بَدَأ "began") or fails on the edition's
Warsh spelling (السموت, ءامنوا). Each fix is keyed on the word as printed, without
vowels, after an optional و/ف and ب/ل/ك and ال, and with an optional attached pronoun.
Run after build_readalong.py whenever a lesson's glossary is rebuilt."""
import json, re, os, sys, unicodedata
N = lambda x: unicodedata.normalize('NFC', x)
R = os.environ.get('REPO', os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
src = open(f'{R}/scripts/readalong/build_readalong.py').read(); ns = {}
exec('import re\n' + '\n'.join(l for l in src.splitlines() if l.startswith(('POEM', 'BASM', 'DIAC', 'RUN'))), ns)
RUN = re.compile(r'[ء-يٱؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]+'); D = re.compile(r'[\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]')
# base (unvowelled) -> (lemma, root, pos, gloss); only=lemmas the analyser gave, if it must match
FIX = {
 'كفر#v': ('كَفَرَ', 'ك ف ر', 'verb', 'disbelieved, denied', {'كَفَّر'}),
 'بعض': ('بَعْض', 'ب ع ض', 'noun', 'some, part of', None),
 'بعد': ('بَعْد', 'ب ع د', 'adverb', 'after, afterwards', {'بُعْد'}),
 'قبل': ('قَبْل', 'ق ب ل', 'adverb', 'before, earlier', {'قِبَل'}),
 'اهل': ('أَهْل', 'ء ه ل', 'noun', 'people, family, folk', None), 'أهل': ('أَهْل', 'ء ه ل', 'noun', 'people, family, folk', None),
 'بين': ('بَيْن', 'ب ء ن', 'adverb', 'between, among', {'بَيِّن'}),
 'ايضا': ('أَيْضاً', 'ء ء ض', 'adverb', 'also, too', None), 'أيضا': ('أَيْضاً', 'ء ء ض', 'adverb', 'also, too', None),
 'لابد': ('لا بُدَّ', 'ب د د', 'adverb', 'inevitably, necessarily (lit. no escape)', None),
 'ابدا': ('أَبَداً', 'ء ب د', 'adverb', 'ever; (with a negative) never', None), 'أبدا': ('أَبَداً', 'ء ب د', 'adverb', 'ever; (with a negative) never', None),
 'جن': ('جِنّ', 'ج ن ن', 'noun', 'jinn', {'لَجِن'}),
 'سم': ('اِسْم', 'س م ء', 'noun', 'name (bi-smi: in the name of)', {'سَمّ'}),
 'كلما': ('كُلَّما', '', 'conjunction', 'whenever, every time', {'كَلْم'}),
 'أمر': ('أَمْر', 'ء م ر', 'noun', 'command; matter, affair', {'أَمَرّ'}), 'امر': ('أَمْر', 'ء م ر', 'noun', 'command; matter, affair', {'أَمَرّ'}),
 'سبع': ('سَبْع', 'س ب ع', 'noun', 'seven; also a beast of prey', {'سَبْع'}), 'سبعا': ('سَبْع', 'س ب ع', 'noun', 'seven', {'سَبْع'}),
 'قط': ('قَطُّ', 'ق ط ط', 'adverb', 'ever; (with a negative) never', {'قَطّ'}),
 'نهار': ('نَهار', 'ن ه ر', 'noun', 'daytime, day', {'نَهار'}),
 'كفر': ('كُفْر', 'ك ف ر', 'noun', 'unbelief, denial (kufr)', {'كَفْر'}),
 'كفار': ('كافِر', 'ك ف ر', 'noun', 'unbelievers (plural of kāfir)', {'فَأْر'}), 'كفارة': ('كَفّارَة', 'ك ف ر', 'noun', 'expiation', {'فَأْر'}),
 'الذ': ('الذ', '', 'particle', 'unclear in the printed text (perhaps الذي, who/which)', {'لَذِي'}),
 'هنا': ('هُنا', '', 'adverb', 'here', None), 'هناك': ('هُناكَ', '', 'adverb', 'there; there is', None),
 'ذو': ('ذُو', '', 'noun', 'possessor of, having', {'ذُو'}), 'ذا': ('ذُو', '', 'noun', 'possessor of, having', {'ذُو'}), 'ذي': ('ذُو', '', 'noun', 'possessor of, having', {'ذُو'}),
 'رحمة': ('رَحْمَة', 'ر ح م', 'noun', 'mercy', {'رَحِم'}),
 'عائشة': ('عائِشَة', '', 'proper noun', 'ʿĀʾisha', {'عائِش'}),
 'يايها': ('يا أَيُّها', '', 'particle', 'O (you who …)', None), 'ياأيها': ('يا أَيُّها', '', 'particle', 'O (you who …)', None),
 'نزول': ('نُزُول', 'ن ز ل', 'noun', 'descent; revelation (of a verse)', None),
 'أنزل': ('أَنْزَلَ', 'ن ز ل', 'verb', 'sent down, revealed', {'نَزَل'}), 'انزل': ('أَنْزَلَ', 'ن ز ل', 'verb', 'sent down, revealed', {'نَزَل'}),
 'خلق': ('خَلْق', 'خ ل ق', 'noun', 'creation; (khuluq) character', {'خُلْق'}),
 'اوليك': ('أُولٰئِكَ', '', 'demonstrative', 'those', None), 'أوليك': ('أُولٰئِكَ', '', 'demonstrative', 'those', None),
 'مومنين': ('مُؤْمِن', 'ء م ن', 'noun', 'believers', None), 'مومنون': ('مُؤْمِن', 'ء م ن', 'noun', 'believers', None),
 'يومنون': ('آمَنَ', 'ء م ن', 'verb', 'they believe', None), 'تومنون': ('آمَنَ', 'ء م ن', 'verb', 'you believe', None),
 'محمدا': ('مُحَمَّد', 'ح م د', 'proper noun', 'Muḥammad', None),
 'عليم': ('عَلِيم', 'ع ل م', 'adjective', 'knowing, all-knowing', None),
 'شديد': ('شَدِيد', 'ش د د', 'adjective', 'severe, intense, strong', None),
 'بيت': ('بَيْت', 'ب ء ت', 'noun', 'house', None),
 'دون': ('دُون', 'د ء ن', 'adverb', 'below; other than; without', {'دُون'}),
 'مبين': ('مُبِين', 'ب ء ن', 'adjective', 'clear, plain', None),
 'ولدا': ('وَلَد', 'ء ل د', 'noun', 'child, son', None),
 'ليس': ('لَيْسَ', 'ل ء س', 'verb', 'is not, are not', None),
 'ليست': ('لَيْسَ', 'ل ء س', 'verb', 'is not (she, it)', None), 'ليسوا': ('لَيْسَ', 'ل ء س', 'verb', 'are not (they)', None),
 'ليسا': ('لَيْسَ', 'ل ء س', 'verb', 'are not (the two)', None), 'لست': ('لَيْسَ', 'ل ء س', 'verb', 'I am not / you are not', {'لَيِس'}),
 'لسنا': ('لَيْسَ', 'ل ء س', 'verb', 'we are not', {'لَيِس'}), 'آبدا': ('أَبَداً', 'ء ب د', 'adverb', 'ever; (with a negative) never', None),
 'تبارك': ('تَبارَكَ', 'ب ر ك', 'verb', 'blessed (be He), exalted', None),
 'سورة': ('سُورَة', 'س ء ر', 'noun', 'sūra, a chapter of the Qurʾān', None), 'سوره': ('سُورَة', 'س ء ر', 'noun', 'sūra, a chapter of the Qurʾān', None),
 'سموت': ('سَماء', 'س م ء', 'noun', 'heavens (plural of samāʾ, sky)', None), 'سموات': ('سَماء', 'س م ء', 'noun', 'heavens (plural of samāʾ, sky)', None),
 'سماوات': ('سَماء', 'س م ء', 'noun', 'heavens (plural of samāʾ, sky)', None),
 'ءامنوا': ('آمَنَ', 'ء م ن', 'verb', 'believed + they', None), 'آمنوا': ('آمَنَ', 'ء م ن', 'verb', 'believed + they', {'آمنوا', 'ءامنوا'}),
 'كفروا': ('كَفَرَ', 'ك ف ر', 'verb', 'disbelieved + they', {'كَفَّر'}),
 'يكفرون': ('كَفَرَ', 'ك ف ر', 'verb', 'they disbelieve', {'كَفَّر'}), 'كفرتم': ('كَفَرَ', 'ك ف ر', 'verb', 'you disbelieved', {'كَفَّر'}),
}
PRE = [('و', 'and + '), ('ف', 'and, so + ')]
PRE2 = [('ب', 'by, with + '), ('ل', 'to, for + '), ('ك', 'like + ')]
SUF = [('هما', ' + their (two)'), ('هم', ' + their'), ('هن', ' + their'), ('ها', ' + her, its'), ('كم', ' + your'), ('نا', ' + our'), ('ه', ' + his, its'), ('ك', ' + your')]
def analyse(w):
    b = D.sub('', w); g = ''
    for p, t in PRE:
        if b.startswith(p) and len(b) > 3: b2 = b[1:]
        else: continue
        if any(b2.startswith(x) for x in ('ب', 'ل', 'ك', 'ال')) or b2 in FIX: b, g = b2, t; break
    for p, t in PRE2:
        if b.startswith(p) and b[1:] in FIX or b.startswith(p + 'ال'): b, g = b[1:], g + t; break
    if b.startswith('ال') and b[2:] in FIX: b, g = b[2:], g + 'the + '
    if b in FIX: return b, g, ''
    for s, t in SUF:
        if b.endswith(s) and b[:-len(s)] in FIX: return b[:-len(s)], g, t
    return None
total = 0

# AK's house renderings on every card (Dec 2026). "Allah", never "God": for Shaykh
# Ibrāhīm, Allah is a personal Name. awliyāʾ are friends of Allah, ʿabd a slave,
# insān a human, iẓhār "show", ʿārif "recognizer". Applied to the analyser's
# English in place, so it holds however the glossary was built.
HOUSE = [
    (r'\b(?:Allah, God|God, Allah)\b', 'Allah (the personal Name)'),
    (r'oh God!, dear God', 'O Allah!'),
    (r'\bGod-fearing\b', 'Allah-fearing'),
    (r'\bGod\b', 'Allah'),
    (r'\bhuman beings\b', 'humans'), (r'\bhuman being\b', 'human'),
    (r'\bsaints\b', 'friends of Allah'), (r'\bsaint\b', 'friend of Allah'),
    # AK: no "manifestation" either — tajallī is an appearing (jalā = appear),
    # maẓhar a place of showing (ẓahara = show), ibdāʾ a showing.
    (r'\brevelations?, manifestations\b', 'appearings'), (r'\brevelation, manifestation\b', 'appearing, disclosure'),
    (r'\bfeatures, manifestations\b', 'places of showing, outward forms'),
    (r'\bexpression, manifestation\b', 'showing, expression'),
    (r'\bgnostics?\b', 'recognizer'),
    (r',\s*manifest\b|\bmanifest,\s*', ''), (r'\bmanifest\b', 'clear'),   # AK: no "manifest"
]
ROOT_HOUSE = {'ع ب د': [(r'\bservants\b', 'slaves'), (r'\bservant\b', 'slave')],
              # tajallī: جلا الأمر كشفه وأظهره، وقد انجلى وتجلّى (Lisān) — it appears, uncovered
              'ج ل ء': [(r'\bbe manifest\b', 'appear'), (r'\bmanifest\b', 'appear')],
              'ج ل و': [(r'\bbe manifest\b', 'appear'), (r'\bmanifest\b', 'appear')],
              # AK 26 Dec, by root and English etymology (scripts/apply-root-renderings.py)
              'و ق ي': [(r'\bpiety\b', 'wariness'), (r'\bgod-?fearing\b', 'wary'), (r'\bdevoutness\b', 'wariness')],
              'خ ل ف': [(r'\bcaliphs\b', 'vicegerents'), (r'\bcaliphate\b', 'vicegerency'), (r'\bcaliph\b', 'vicegerent'), (r'\bdeputy\b', 'vicegerent')],
              'ن ف س': [(r'\bsouls\b', 'selves'), (r'\bsoul\b', 'self')],
              'ر و ح': [(r'\bsouls\b', 'spirits'), (r'\bsoul\b', 'spirit')],
              'ف ن ي': [(r'\bannihilation\b', 'passing away'), (r'\bannihilate\b', 'pass away')],
              'ع ج ز': [(r'\bmiracles\b', 'inimitable signs'), (r'\bmiracle\b', 'inimitable sign')],
              'ح س ن': [(r'\bexcellence\b', 'beautiful-doing')],
              'و ج د': [(r'\bexistence\b', 'finding'), (r'\bexistent\b', 'found')],
              'ء ي ي': [(r'\bverses\b', 'āyāt'), (r'\bverse\b', 'āyah')]}
def zhr(lem, gl):
    # AK: ẓahara is "to show" — iẓhār (أظهر) shows something, ẓahara shows itself,
    # ẓāhir is what shows, the outward. Never "manifest", never "appear" (that is jalā).
    gl = re.sub(r'\bmanifest(ed|s|ing)?\b', lambda m: 'show' + (m.group(1) or ''), gl)
    gl = re.sub(r'\bbe show\b', 'be shown', gl)
    gl = re.sub(r'\bappearance\b', 'showing', gl)
    gl = re.sub(r'\bappear(s|ed|ing)?\b', lambda m: 'show' + (m.group(1) or ''), gl)
    gl = re.sub(r'\bapparent\b', 'outward', gl)
    return gl
def dedupe(gl):
    out = []
    for part in gl.split(' + '):
        seen = []
        for x in [y.strip() for y in part.split(',')]:
            if x and x not in seen: seen.append(x)
        out.append(', '.join(seen))
    return ' + '.join(out)
def house(v):
    lem, root, pos, gl = v
    for a, b in HOUSE + ROOT_HOUSE.get(root, []): gl = re.sub(a, b, gl)
    if root == 'ظ ه ر': gl = zhr(lem, gl)
    return [lem, root, pos, dedupe(gl)]

for L in range(1, 57):
    f = f'{R}/public/readalong/{L}.json'; d = json.load(open(f))
    les = json.load(open(f'{R}/src/data/lessons/{L:02d}.json'))
    paras = [l for l in les['arabicBody'].split('\n') if l.strip() and not (ns['POEM'].match(l.strip()) or ns['BASM'].match(l.strip()))]
    idx = {tuple(v): i for i, v in enumerate(d['v'])}; n = 0
    for p, ids in d['i'].items():
        ws = [m.group() for m in RUN.finditer(re.sub(r"\[\d+\]", "", paras[int(p)])) if re.search('[ء-يٱ]', m.group())]
        if len(ws) != len(ids): continue
        for j, w in enumerate(ws):
            a = analyse(w)
            if not a: continue
            base, pre, suf = a; lem, root, pos, gl, only = FIX[base]
            if only and N(d['v'][ids[j]][0]) not in {N(o) for o in only} and base + '#v' in FIX: lem, root, pos, gl, only = FIX[base + '#v']
            if only and N(d['v'][ids[j]][0]) not in {N(o) for o in only}: continue
            v = (lem, root, pos, pre + gl + suf)
            if list(v) == d['v'][ids[j]]: continue
            if v not in idx: idx[v] = len(d['v']); d['v'].append(list(v))
            ids[j] = idx[v]; n += 1
    for k, v in enumerate(d['v']):
        h = house(v)
        if h != v: d['v'][k] = h; n += 1
    if n: json.dump(d, open(f, 'w'), ensure_ascii=False, separators=(',', ':'))
    total += n
print('corrected', total, 'words')
