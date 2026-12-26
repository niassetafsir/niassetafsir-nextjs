#!/usr/bin/env python3
""""soul" where the Arabic paragraph has both nafs and rūḥ, read one by one (26 Dec 2026).
Every one renders nafs, so it becomes "self", except L8 ¶29 "takes his soul" (يقبض روحه,
spirit). Left as they are: L16 ¶48 (the Lote-Tree leaf), and three glosses of dābba or wāzira
with no nafs behind them (L25 ¶53, L42 ¶25, L51 ¶82)."""
import json, re, sys, os
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AL = json.load(open(f'{REPO}/src/data/bilingualAlignment.json'))
PARAS = {3: [8], 4: [43], 7: [6, 63], 8: [29], 10: [38], 13: [47], 14: [34], 16: [49], 17: [80], 18: [40], 20: [26],
         30: [27], 37: [33, 55], 40: [6], 42: [2, 54], 43: [89], 44: [87], 45: [3], 55: [33]}
n = 0
for L, ars in PARAS.items():
    fn = f'{REPO}/src/data/lessons/{L:02d}.json'; raw = open(fn).read(); d = json.loads(raw)
    chunks = re.split(r'(?=<p[^>]*>)', d['englishText'])
    idx = [k for k, m in enumerate(chunks) if re.match(r'<p[^>]*\bclass="[^"]*\ben-para', m) and re.sub(r'<[^>]+>', '', m).strip()]
    ens = {j for b in AL[str(L)]['blocks'] if set(b['arabicIndices']) & set(ars) for j in b['englishIndices']}
    for j in ens:
        c = chunks[idx[j]]
        if L == 8: c = c.replace('takes his soul', 'takes his spirit')
        c, k1 = re.subn(r'\bsoul-spirit\b', 'self-spirit', c)
        c, k2 = re.subn(r'\bsouls\b', 'selves', c); c, k3 = re.subn(r'\bSouls\b', 'Selves', c)
        c, k4 = re.subn(r'\bsoul\b', 'self', c); c, k5 = re.subn(r'\bSoul\b', 'Self', c)
        c = re.sub(r'\ba self (?=for|is|comes|argues|will)', 'a self ', c)
        chunks[idx[j]] = c; n += k1 + k2 + k3 + k4 + k5
    if '--write' in sys.argv:
        d['englishText'] = ''.join(chunks); json.dump(d, open(fn, 'w'), ensure_ascii=False, indent=2 if raw.startswith('{\n  ') else None)
print(n, 'changed')
