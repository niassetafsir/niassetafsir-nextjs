"""AK's term rulings applied to the published English (Lessons 1–18), each instance
read in its sentence (26 Dec 2026):
- ʿabd is "slave": "servant(s) of Allah" → "slave(s) of Allah".
- awliyāʾ are "friends of Allah": "the saints" → "the friends of Allah".
- wujūd is "finding": "existent things" → "found things", and the like.
- iẓhār / aẓhara is "show", not "manifest": transitive "make manifest" → "show".
- tajallī and ẓahara are "appear": جلا الأمر كشفه وأظهره، وقد انجلى وتجلّى (Lisān) —
  "manifests Himself" → "appears", "become manifest" → "appear"; ẓāhir "apparent".
Left as they are: mubīn ("a manifest enemy", "manifest error" — clear, plain), and
the English of the āyāt themselves inside « »."""
import json, re, sys
WRITE = '--write' in sys.argv
WORD = [  # (pattern, replacement) applied everywhere in englishText
    (r'\bservants of Allah\b', 'slaves of Allah'), (r'\bservant of Allah\b', 'slave of Allah'),
    (r'\bthe saints\b', 'the friends of Allah'),
    (r'\bexistent things\b', 'found things'),
]
EXACT = {  # lesson: [(old, new)] — each must occur exactly once
    1: [('there was no existent other than Him', 'there was nothing found other than Him')],
    4: [('asked him to make manifest to them who had killed', 'asked him to show them who had killed'),
        ('to make his killer manifest to us', 'to show us his killer'),
        ('We ask you to make manifest to us the killer', 'We ask you to show us the killer')],
    7: [('there is nothing rightfully existent other than Allah', 'there is nothing rightfully found other than Allah')],
    9: [('when they are non-existent, in the loins', 'when they are not yet found, in the loins'),
        ('the knowing here is a making manifest to the people', 'the knowing here is a showing to the people')],
    17: [('the disobedient may be made manifest', 'the disobedient may be shown'),
         ('must manifest itself:  al-Ākhir  must be manifested', 'must appear:  al-Ākhir  must appear'),
         ('how is  al-Ākhir  manifested?', 'how does  al-Ākhir  appear?'),
         ('al-Ākhir  must be manifested too', 'al-Ākhir  must appear too'),
         ('Pre-eternity must be manifested in post-eternity', 'Pre-eternity must appear in post-eternity')],
    3: [('what you make manifest, from your saying', 'what you show, from your saying'),
        ('so that justice may become manifest among them', 'so that justice may appear among them')],
    5: [('with a knowing of manifestation', 'with a knowing that shows')],
    12: [('when Allah created him and manifested Himself in him', 'when Allah created him and appeared in him'),
         ('the truth having become manifest to him', 'the truth having appeared to him')],
    13: [('the place where He manifests Himself to His beloved', 'the place where He appears to His beloved'),
         ('were He to manifest Himself to them', 'were He to appear to them'),
         ('manifested Himself by all His names to the prophets', 'appeared by all His names to the prophets'),
         ('each name manifested itself in a prophet, just as each prophet is manifested in a', 'each name appeared in a prophet, just as each prophet appears in a'),
         ('has manifested in it a name other than the one manifested in another', 'has appearing in it a name other than the one appearing in another'),
         ('When the names manifest themselves in the prophets', 'When the names appear in the prophets'),
         ('prophethood manifests itself in the', 'prophethood appears in the'),
         ('away and manifested Himself by His light', 'away and appeared by His light')],
    15: [('what you make manifest of deeds', 'what you show of deeds'),
         ('making them manifest, and whenever it makes them manifest', 'showing them, and whenever it shows them'),
         ('with a knowledge that becomes manifest', 'with a knowledge that appears'),
         ('Allah, Blessed and Exalted, manifests Himself to the people of the Garden', 'Allah, Blessed and Exalted, appears to the people of the Garden'),
         ('while He manifests Himself by His name the Avenger', 'while He appears by His name the Avenger')],
    16: [('is what is manifest: the unseen and the witnessed', 'is what is apparent: the unseen and the witnessed'),
         ('The <em>mulk</em> is what is manifest and', 'The <em>mulk</em> is what is apparent and')],
    18: [('what has become manifest of created things', 'what has appeared of created things'),
         ('what has not become manifest', 'what has not appeared')],
}
MULTI = {9: [('with a knowing that makes manifest', 'with a knowing that shows')]}
n = 0
for L in range(1, 19):
    fn = f'src/data/lessons/{L:02d}.json'; raw = open(fn).read(); d = json.loads(raw)
    t = d.get('englishText') or ''
    if not t: continue
    for a, b in WORD:
        t, k = re.subn(a, b, t); n += k
    for a, b in EXACT.get(L, []):
        # tolerate markup or doubled spaces between words
        rx = re.compile(r'(?:\s|<[^>]+>)+'.join(map(re.escape, a.split())))
        hits = rx.findall(t)
        if len(hits) != 1: sys.exit(f'L{L}: {a!r} found {len(hits)} times')
        t = rx.sub(b, t); n += 1
    for a, b in MULTI.get(L, []):
        rx = re.compile(r'(?:\s|<[^>]+>)+'.join(map(re.escape, a.split())))
        t, k = rx.subn(b, t); n += k
    if WRITE and t != d['englishText']:
        d['englishText'] = t
        json.dump(d, open(fn, 'w'), ensure_ascii=False, indent=2 if raw.startswith('{\n  ') else None)
print(n, 'changes', 'written' if WRITE else '(dry run)')
