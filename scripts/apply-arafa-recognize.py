#!/usr/bin/env python3
"""ʿ-r-f is "recognize" (AK, 16 and 28 Nov 2026), read case by case on 26 Dec: each
English "know" below stands for an ʿ-r-f word in its Arabic paragraph. Left as "know"
where ʿ-r-f only means being acquainted with something or able to do it (AK's exception):
knowing a place, a road, an address, poetry, how to read, what happened."""
import json, re, sys, os
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIX = [
 (4, "make known to me who he is", "make me recognize who he is"),
 (4, "If I made him known to you", "If I made you recognize him"),
 (4, "what He has made known to you in the Torah", "what He has made you recognize in the Torah"),
 (13, "nor do I know Mūsā", "nor do I recognize Mūsā"),
 (13, "the marriage known today", "the marriage recognized today"),
 (15, "We gave the Book know him", "We gave the Book recognize him"),
 (15, "«they know their own sons", "«they recognize their own sons"),
 (26, "whose worth none knows but Allah", "whose worth none recognizes but Allah"),
 (27, "whose antecedent is not known", "whose antecedent is not recognized"),
 (29, "knows their owner", "recognizes their owner"),
 (30, "They did not know that the verb", "They did not recognize that the verb"),
 (30, "He loved no other and knew no other", "He loved no other and recognized no other"),
 (34, "has come down, who knows «There", "has come down, who recognizes «There"),
 (34, "with punishment, who knows «And", "with punishment, who recognizes «And"),
 (34, "threatened him, who knows «Allah", "threatened him, who recognizes «Allah"),
 (36, "have come to know the matter of women", "have come to recognize the matter of women"),
 (41, "and speak a known word» (Q. 33:32)", "and speak a recognized word» (Q. 33:32)"),
 (41, "So «speak a known word»", "So «speak a recognized word»"),
 (41, "no one in this town knows me", "no one in this town recognizes me"),
 (41, "whoever prays not knowing who is on his right", "whoever prays not recognizing who is on his right"),
 (45, "you will know a road", "you will recognize a road"),
 (46, "which He has made known to them» (Q. 47:6)", "which He has made recognizable to them» (Q. 47:6)"),
 (46, "which He has made known to them». «O you", "which He has made recognizable to them». «O you"),
 (46, "We would have made them known to you", "We would have made you recognize them"),
 (47, "We do not know \"the Entirely Merciful\"", "We do not recognize \"the Entirely Merciful\""),
 (47, "so that it may be known that they have prayed", "so that it may be recognized that they have prayed"),
 (47, "had He made known to us", "had He made us recognize"),
 (48, "peoples and tribes that you may know one another» (Q. 49:13), He", "peoples and tribes that you may recognize one another» (Q. 49:13), He"),
 (48, "that they may know one another", "that they may recognize one another"),
 (48, "a measure which the angel knows", "a measure which the angel recognizes"),
 (49, "Otherwise we know that the womb is clear", "Otherwise we recognize that the womb is clear"),
 (49, "Do you not know me?", "Do you not recognize me?"),
 (52, "Whoever would like to know the character of Muḥammad", "Whoever would like to recognize the character of Muḥammad"),
 (55, "So that the Chosen One ﷺ would know", "So that the Chosen One ﷺ would recognize"),
 (56, "the making known of the Presence of the Entity", "the recognition of the Presence of the Entity"),
 (56, "in making His Entity known", "in making His Entity recognized"),
 (56, "so that we know that the Qurʾan came to him", "so that we recognize that the Qurʾan came to him"),
]
def rx(s):
    out = []
    for w in s.split(' '):
        w = re.escape(w).replace("'", "(?:'|&#x27;|’)").replace('"', '(?:"|&quot;)').replace('«', '(?:<[^>]+>)*«').replace('»', '»(?:<[^>]+>)*')
        out.append(w)
    return re.compile(r'(?:\s|<[^>]+>)+'.join(out))
miss = []; done = 0
for L in sorted({x[0] for x in FIX}):
    fn = f'{REPO}/src/data/lessons/{L:02d}.json'; raw = open(fn).read(); d = json.loads(raw); t = d['englishText']
    for l, a, b in FIX:
        if l != L: continue
        r = rx(a); hits = r.findall(t)
        if len(hits) != 1: miss.append((L, a, len(hits))); continue
        m = r.search(t)
        # keep any markup inside the matched span by replacing only the word that changes
        seg = m.group(0)
        for ow, nw in zip(a.split(' '), b.split(' ')):
            pass
        new = re.sub(r'\bknows\b', 'recognizes', seg) if 'knows' in a else seg
        new = re.sub(r'\bknow\b', 'recognize', new); new = re.sub(r'\bknew\b', 'recognized', new)
        new = re.sub(r'\bknowing\b', 'recognizing', new)
        new = re.sub(r'\bmade (him|them) known to you\b', r'made you recognize \1', new)
        new = re.sub(r'\bmake known to me\b', 'make me recognize', new)
        new = re.sub(r'\bmade known to you\b', 'made you recognize', new)
        new = re.sub(r'\bmade known to them\b', 'made recognizable to them', new)
        new = re.sub(r'\bmade known to us\b', 'made us recognize', new)
        new = re.sub(r'\bmaking known\b', 'recognition', new)
        new = re.sub(r'\bEntity known\b', 'Entity recognized', new)
        new = re.sub(r'\bbe known\b', 'be recognized', new)
        new = re.sub(r'\bnot known\b', 'not recognized', new)
        new = re.sub(r'\bknown (word|today)\b', r'recognized \1', new)
        if new == seg: miss.append((L, a, 'no change')); continue
        t = t[:m.start()] + new + t[m.end():]; done += 1
    if '--write' in sys.argv:
        d['englishText'] = t; json.dump(d, open(fn, 'w'), ensure_ascii=False, indent=2 if raw.startswith('{\n  ') else None)
print(done, 'changed'); print(miss)
