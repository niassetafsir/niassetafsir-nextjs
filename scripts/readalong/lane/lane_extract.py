"""Opening sense of each root in Lane's Lexicon (laneslexicon/xml, from Perseus' TEI).
Usage: python3 lane_extract.py <laneslexicon/xml checkout> lane_first.json

For each root, the first entry that has an English gloss gives it: the text from its
first italic gloss up to the first source-list parenthesis, colon or section mark.
Arabic forms inside are dropped. Some roots' first entry is grammar only (أله opens
with the vowelling of أَلَهَ), so later entries are tried in turn."""
import re, json, glob, sys, html

def sense(t):
    t = re.sub(r'<(foreign|orth)[^>]*>.*?</\1>', ' ', t, flags=re.S)
    t = re.sub(r'<hi[^>]*>', '\x01', t); t = re.sub(r'<[^>]+>', '', t)
    t = re.sub(r'\s+', ' ', html.unescape(t))
    # "i. q. <Arabic> [gloss]": the same as another word. Lane's own sense follows it.
    t = re.sub(r'\x01\s*i\. ?q\.[^\x01\[]*(\[[^\]]*\])?[^\x01]*', ' ', t)
    i = t.find('\x01')
    if i < 0: return None
    g = t[i:].replace('\x01', '')
    g = re.split(r'\s?\((?=[A-Z][A-Za-z]*\*?[,.)\s])|:|;\s|―', g)[0]
    g = re.sub(r'\s*\[.*?\]\s*', ' ', g)
    if ']' in g: g = g[g.rindex(']') + 1:]          # a bracket opened before the gloss
    if '[' in g: g = g[:g.index('[')]               # one the cut left open
    g = re.sub(r'\s+', ' ', g).strip(' ,;:.↓*')
    return g[:150] if len(g) > 3 else None

bodies = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.xml')):
    s = open(f, encoding='utf8').read()
    for m in re.finditer(r'<div2 n="([^"]+)" type="root".*?(?=<div2 |\Z)', s, re.S):
        # A div can file several roots under one head: "sEw and sEY", "khl khm khn khY",
        # "nwE &amp;c."; a stray vowel can trail one ("mlA^a").
        for k in re.split(r'\s+and\s+|\s+|,', html.unescape(m.group(1)).replace('&c.', '')):
            k = re.sub(r'(?<=\^)[aiu]$', '', k)
            if k.strip('.'): bodies.setdefault(k, []).append(m.group(0))
out = {}
for k, bs in bodies.items():
    # A short cross-reference div ("see …") can name a root that has its own entry: longest first.
    for body in sorted(bs, key=len, reverse=True):
        g = next((g for e in re.finditer(r'<entryFree.*?</entryFree>', body, re.S) if (g := sense(e.group(0)))), None)
        if g: out[k] = g; break
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False)
print(len(out), 'roots')
