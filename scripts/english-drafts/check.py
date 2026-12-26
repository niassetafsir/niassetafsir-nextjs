import json, re, collections, sys
REPO = '/home/claude/niassetafsir-nextjs'
cites = json.load(open(f'{REPO}/src/data/verseCitations.json'))

def refs_en(t):
    out = set()
    for m in re.finditer(r'Q\.\s*(\d+):(\d+)(?:[–-](\d+))?', t or ''):
        s, a, b = int(m.group(1)), int(m.group(2)), int(m.group(3) or m.group(2))
        for x in range(a, min(b, a + 30) + 1): out.add((s, x))
    return out

def refs_ar(L, j):
    out = set()
    for v in (cites.get(str(L), {}).get(str(j), {}) or {}).values():
        for part in v.split('-'):
            s, a = part.split(':'); out.add((int(s), int(a)))
        if '-' in v:
            (s1, a1), (s2, a2) = [tuple(map(int, p.split(':'))) for p in v.split('-')]
            if s1 == s2:
                for x in range(a1, a2 + 1): out.add((s1, x))
    return out

def words(t): return re.findall(r"[A-Za-zʿʾĀ-ž\u1e00-\u1eff']+", t or '')

flags = collections.defaultdict(list)
stats = collections.Counter()
for L in range(19, 57):
    d = json.load(open(f'/home/claude/rekey/out/lesson-{L:02d}-draft.json'))
    P = d['paragraphs']
    draft = {p['n']: p for p in json.load(open(f'/home/claude/drafts/{L:02d}.json'))['paragraphs']}
    for p in P:
        j, en = p['n'], p['en']
        if not en: continue
        stats['paras'] += 1
        # 1. verse refs: English vs this Arabic paragraph vs neighbours
        E, A = refs_en(en), refs_ar(L, j)
        if E and A:
            stats['both'] += 1
            if E & A: stats['agree'] += 1
            else:
                near = set().union(*[refs_ar(L, k) for k in (j - 2, j - 1, j + 1, j + 2)])
                flags['refs-disagree' + ('-neighbour' if E & near else '')].append((L, j, sorted(E)[:4], sorted(A)[:4]))
        # 2. nothing lost but punctuation
        src = ' '.join(draft[n]['en'] for n in p['from'])
        a, b = collections.Counter(w.lower() for w in words(src)), collections.Counter(w.lower() for w in words(en))
        lost = a - b
        allowed = {'manifest', 'manifests', 'manifested', 'manifesting', 'manifestation', 'manifestations', 'servant', 'servants',
                   'existent', 'existents', 'make', 'makes', 'made', 'making', 'become', 'became', 'becomes', 'becoming', 'non', 'things',
                   'himself', 'itself', 'themselves', 'is', 'are', 'was', 'were', 'be', 'it', 'them', 'none'}
        bad = {w: c for w, c in lost.items() if w not in allowed}
        if bad: flags['words-lost'].append((L, j, bad))
        # 3. artefacts of the rules
        for rx, name in [(r'\b(?:a|the|this) clear\b(?! (?:\w+))', 'dangling-clear'),
                         (r'\bclear (?:Himself|itself|to)\b', 'clear-verb'),
                         (r'\b(?:is|are|was|were|be) (?:appear|show)\b', 'be+verb'),
                         (r'\bthe found\b(?! things)', 'the-found'),
                         (r'\b(?:Slave|slave)s? (?:of|for) (?:the )?(?:king|ruler|him|her|people)\b', 'slave-of-human'),
                         (r'[,.]\s*[,.]', 'double-punct'), (r'\. [a-z]', 'lowercase-after-stop'),
                         (r'\s,', 'space-comma'), (r',\s*»', 'comma-before-close'), (r'«\s*,', 'comma-after-open'),
                         (r'^\s*[,.]', 'leading-punct'), (r'\b(\w+) \1\b', 'doubled-word'),
                         (r'\bshowed (?:to|in|at)\b', 'showed-intrans')]:
            for m in re.finditer(rx, en):
                if name == 'doubled-word' and m.group(1).lower() in ('that', 'had', 'is', 'very', 'O'): continue
                flags[name].append((L, j, en[max(0, m.start() - 50):m.end() + 40]))
        # 4. length ratio
        r = len(en) / max(1, len(p['ar']))
        if r < 0.45 or r > 3.2: flags['length'].append((L, j, round(r, 2), len(p['ar'])))
print(dict(stats))
for k, v in sorted(flags.items(), key=lambda x: -len(x[1])):
    print(f'\n## {k}: {len(v)}')
    for x in v[:int(sys.argv[1]) if len(sys.argv) > 1 else 6]: print('  ', x)
json.dump({k: v for k, v in flags.items()}, open('/home/claude/rekey/flags.json', 'w'), ensure_ascii=False, indent=0)
