"""AK's term rulings applied to the published English (Lessons 1–18), each instance
read in its sentence (26 Dec 2026):
- ʿabd is "slave": "servant(s) of Allah" → "slave(s) of Allah".
- awliyāʾ are "friends of Allah": "the saints" → "the friends of Allah".
- wujūd is "finding": "existent things" → "found things", and the like.
- iẓhār / aẓhara is "show", not "manifest": transitive "make manifest" → "show".
Left as they are: mubīn ("a manifest enemy", "manifest error" — an adjective,
not iẓhār), tajallī ("manifests Himself"), intransitive ẓahara ("become manifest"),
and the English of the āyāt themselves inside « »."""
import json, re, sys
WRITE = '--write' in sys.argv
WORD = [  # (pattern, replacement) applied everywhere in englishText
    (r'\bservants of Allah\b', 'slaves of Allah'), (r'\bservant of Allah\b', 'slave of Allah'),
    (r'\bthe saints\b', 'the friends of Allah'),
    (r'\bexistent things\b', 'found things'),
]
EXACT = {  # lesson: [(old, new)] — each must occur exactly once
    1: [('there was no existent other than Him', 'there was nothing found other than Him')],
    3: [('what you make manifest, from your saying', 'what you show, from your saying')],
    4: [('asked him to make manifest to them who had killed', 'asked him to show them who had killed'),
        ('to make his killer manifest to us', 'to show us his killer'),
        ('We ask you to make manifest to us the killer', 'We ask you to show us the killer')],
    7: [('there is nothing rightfully existent other than Allah', 'there is nothing rightfully found other than Allah')],
    9: [('when they are non-existent, in the loins', 'when they are not yet found, in the loins'),
        ('the knowing here is a making manifest to the people', 'the knowing here is a showing to the people')],
    15: [('what you make manifest of deeds', 'what you show of deeds'),
         ('making them manifest, and whenever it makes them manifest', 'showing them, and whenever it shows them')],
    17: [('the disobedient may be made manifest', 'the disobedient may be shown')],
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
