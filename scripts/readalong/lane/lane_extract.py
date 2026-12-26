"""Opening sense of each root in Lane's Lexicon (laneslexicon/xml, from Perseus' TEI).
Takes the text from the first italic gloss of the root's first entry up to the first
source-list parenthesis or colon; Arabic forms inside are dropped."""
import re, json, glob, sys, html
out = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.xml')):
    s = open(f, encoding='utf8').read()
    for m in re.finditer(r'<div2 n="([^"]+)" type="root".*?(?=<div2 |\Z)', s, re.S):
        key, body = m.group(1), m.group(0)
        if key in out: continue
        e = re.search(r'<entryFree.*?</entryFree>', body, re.S)
        if not e: continue
        t = e.group(0)
        t = re.sub(r'<(foreign|orth)[^>]*>.*?</\1>', ' ', t, flags=re.S)
        t = re.sub(r'<hi[^>]*>', '\x01', t); t = re.sub(r'<[^>]+>', '', t)
        t = re.sub(r'\s+', ' ', html.unescape(t))
        i = t.find('\x01')
        if i < 0: continue
        g = t[i:].replace('\x01', '')
        g = re.split(r'\s?\((?=[A-Z][A-Za-z]*\*?[,.)\s])|:|;\s|―', g)[0]
        g = re.sub(r'\s*\[.*?\]\s*', ' ', g)
        g = re.sub(r'\s+', ' ', g).strip(' ,;:.↓*')
        if len(g) > 3: out[key] = g[:150]
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False)
print(len(out))
