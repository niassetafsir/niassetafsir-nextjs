"""Re-key the Drive English drafts 19-56 to the site's current paragraphs and apply
AK's house rules. Writes /home/claude/rekey/out/lesson-NN-draft.json and report.md."""
import json, re, sys, os, importlib.util
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from align import align, grams, norm
spec = importlib.util.spec_from_file_location('sd', '/home/claude/niassetafsir-nextjs/scripts/remove-semicolons-dashes-english.py')
src = open(spec.origin).read().split('\ntot = [0, 0]')[0]
sd = {'__file__': spec.origin}; exec(src, sd)
fix_para = sd['fix_para']

ADJ_NOUNS = r'(?:enemy|error|sorcery|opening|serpent|argument|arguments|proof|proofs|miracles?|authority|warrant|loss|sin|indecency|light|victory|signs?|clarity|truth|book|warner|triumph)'

def manifest(t, ar):
    R = 'appear' if re.search(r'تجل|يجلي|يجليه|انجل|جلاء|جلاه|جلوة', ar) else 'show'
    A = {'appear': ('appears', 'appeared', 'appear', 'appearing', 'appearing', 'appearings'),
         'show': ('shows', 'showed', 'show', 'showing', 'showing', 'showings')}[R]
    s = t
    s = re.sub(r'\bloc(us|i) of manifestation\b', lambda m: 'loc' + m.group(1) + ' of showing', s)
    s = re.sub(r'\bknowledge of manifestation\b', 'knowledge of showing', s)
    s = re.sub(r'\bmanifests (Himself|itself|themselves)\b', lambda m: A[0] if R == 'appear' else 'shows ' + m.group(1), s)
    s = re.sub(r'\bmanifested (Himself|itself|themselves)\b', lambda m: A[1] if R == 'appear' else 'showed ' + m.group(1), s)
    s = re.sub(r'\bmanifest (Himself|itself|themselves)\b', lambda m: A[2] if R == 'appear' else 'show ' + m.group(1), s)
    # transitive iẓhār: make X manifest -> show X
    obj = r'((?:it|them|that|this|him|her|his \w+|the \w+) )?'
    s = re.sub(r'\b(is|are|was|were|be|been|being) made manifest\b', lambda m: m.group(1) + (' made to appear' if R == 'appear' else ' shown'), s)
    s = re.sub(r'\b(had|has|have) (?:become|became) manifest\b', lambda m: m.group(1) + (' appeared' if R == 'appear' else ' shown'), s)
    s = re.sub(r'\b(had|has|have) made ((?:it|them|that|this|him|her|his \w+|the \w+) )?manifest\b',
               lambda m: m.group(1) + ' ' + ('made ' + (m.group(2) or 'it ') + 'appear' if R == 'appear' else 'shown' + (' ' + m.group(2).strip() if m.group(2) else '')), s)
    if R == 'appear':
        V = {'makes': 'makes', 'making': 'making', 'made': 'made', 'make': 'make'}
        for v in V:
            s = re.sub(r'\b' + v + ' ' + obj + r'manifest\b', lambda m, v=v: v + ' ' + (m.group(1) or 'it ') + 'appear', s)
    s = re.sub(r'\bmakes ' + obj + r'manifest\b', lambda m: 'shows' + (' ' + m.group(1).strip() if m.group(1) else ''), s)
    s = re.sub(r'\bmaking ' + obj + r'manifest\b', lambda m: 'showing' + (' ' + m.group(1).strip() if m.group(1) else ''), s)
    s = re.sub(r'\bmade ' + obj + r'manifest\b', lambda m: ('showed ' + m.group(1).strip()) if m.group(1) else 'showed', s)
    s = re.sub(r'\bmake ' + obj + r'manifest\b', lambda m: 'show' + (' ' + m.group(1).strip() if m.group(1) else ''), s)
    s = re.sub(r'\b(is|are|was|were|be|been) made manifest\b', lambda m: m.group(1) + ' shown', s)
    s = re.sub(r'\b(is|are|was|were|be|been) shown\b', r'\1 shown', s)
    s = re.sub(r'\bbecomes manifest\b', A[0], s); s = re.sub(r'\bbecame manifest\b', A[1], s)
    s = re.sub(r'\bbecome manifest\b', A[2], s); s = re.sub(r'\bbecoming manifest\b', A[3], s)
    s = re.sub(r'\bmanifestations\b', A[5], s); s = re.sub(r'\bmanifestation\b', A[4], s)
    s = re.sub(r'\bmanifesting\b', A[3], s); s = re.sub(r'\bmanifested\b', A[1], s)
    s = re.sub(r'\bmanifests\b', A[0], s)
    s = re.sub(r'\bmanifest\b', 'clear', s)     # mubīn and the remaining adjectives
    s = re.sub(r'\bclear and clear\b', 'clear and plain', s)
    return s

def terms(t, ar):
    if not re.search(r'خاد|خدا|خدم', ar):
        t = re.sub(r'\bservants\b', 'slaves', t); t = re.sub(r'\bservant\b', 'slave', t)
        t = re.sub(r'\bServants\b', 'Slaves', t); t = re.sub(r'\bServant\b', 'Slave', t)
    t = re.sub(r'\bnon-existent\b', 'not found', t)
    t = re.sub(r'\bexistent things\b', 'found things', t)
    t = re.sub(r'\bexistents\b', 'found things', t)
    t = re.sub(r'\bexistent\b', 'found', t)
    t = re.sub(r'\bGod\b', 'Allah', t)
    t = re.sub(r'\bthe saints\b', 'the friends of Allah', t)
    t = t.replace('None manifests it at its time', 'None makes it appear at its time')   # Q 7:187 lā yujallīhā
    t = manifest(t, ar)
    # AK: ẓahara is "show", jalā is "appear". Where the Arabic has ẓ-h-r and neither jalā nor badā, the draft's "appear" is ẓahara.
    if re.search(r'ظهر|ظهور|ظاهر|أظهر|تظهر|يظهر', ar) and not re.search(r'تجل|يجلي|انجل|جلاء|جلاه|جلوة|بدا|يبدو|تبدو|بدت|يبدي', ar):
        t = re.sub(r'\bbecame apparent\b', 'showed', t); t = re.sub(r'\bbecome apparent\b', 'show', t)
        t = re.sub(r'\bapparent sense\b', 'outward sense', t)
        t = re.sub(r'\bmade to appear\b', 'made to show', t)
        for a, b in (('appearing', 'showing'), ('appeared', 'showed'), ('appears', 'shows'), ('appear', 'show')):
            t = re.sub(r'\b' + a + r'\b', b, t)
    t = re.sub(r'\b(has|have|had)( not| not yet| yet)? showed\b', r'\1\2 shown', t)
    t = t.replace('as shows in the verse', 'as is shown in the verse')
    t = t.replace('her innocence would never have appeared', 'her innocence would never have shown')
    return t

def clean(t):
    p = fix_para('<p>' + t.replace('<', '\x01') + '</p>')
    t = p[3:-4].replace('\x01', '<').strip()
    t = re.sub(r'^[\s,.;:]+', '', t)
    t = re.sub(r'(^|(?<![\s(]b)(?<![\s(]bt)(?<!\bi\.e)[.!?]\s+|(?<![\s(]b)[.!?]\s*[«⟨]\s*)al-', lambda m: m.group(1) + 'Al-', t)
    t = re.sub(r',\s*»', '»', t); t = re.sub(r'\s+,', ',', t)
    t = re.sub(r'\b(had|has|have) showed\b', r'\1 shown', t)
    t = t.replace('nothing more. and I see', 'nothing more. And I see')
    t = re.sub(r'\bbecame not found\b', 'were no longer found', t)
    t = re.sub(r'\bbecome not found\b', 'be found no longer', t)
    if t[:1].islower(): pass   # paragraph continuing a sentence from the one before: left as drafted
    return t

os.makedirs('/home/claude/rekey/out', exist_ok=True)
rep = ['# English drafts 19–56, re-keyed to the site text (26 Dec 2026)', '',
       'Each draft paragraph was matched to the site’s current Arabic paragraph in order. Draft paragraphs the site has since joined were joined in the English too. Apparatus paragraphs (no English) were dropped. House rules applied: slave (ʿabd, except where the Arabic has khādim), found (mawjūd), show / appear for iẓhār and tajallī by the Arabic of each paragraph, clear for mubīn, no "manifest", no semicolons, no long dashes.', '',
       '| Lesson | Site ¶ | With English | Apparatus (left untranslated, as in the draft) | No draft at all | Joined ¶ | To check |', '|---|---|---|---|---|---|---|']
checks = []
for L in range(19, 57):
    d, D, C, A, S = align(L)
    out = []
    for j, c in enumerate(C):
        src = [i for i in range(len(D)) if A[i] == j and (D[i].get('en') or '').strip()]
        en = ' '.join(D[i]['en'].strip() for i in src)
        ar_all = c + ' ' + ' '.join(D[i]['ar'] for i in src)
        en = clean(terms(en, ar_all)) if en else None
        app = [D[i]['n'] for i in range(len(D)) if A[i] == j and not (D[i].get('en') or '').strip()]
        rec = {'n': j, 'ar': c, 'en': en, 'from': [D[i]['n'] for i in src]}
        if not en: rec['status'] = 'marker' if re.fullmatch(r'\s*\[\d+\]\s*', c) else ('apparatus' if app else 'untranslated')
        out.append(rec)
        for i in src:
            g = grams(norm(D[i]['ar']))
            if g and max(S[i]) < 0.25 and len(norm(D[i]['ar'])) > 6:
                checks.append((L, j, D[i]['n'], D[i]['en'][:90]))
    nd = {k: v for k, v in d.items() if k != 'paragraphs'}
    nd['status'] = 'draft-rekeyed-awaiting-AK'
    nd['rekeyed'] = '2026-12-26: keyed to the site arabicBody paragraph index (poem and basmala lines dropped)'
    nd['paragraphs'] = out
    json.dump(nd, open(f'/home/claude/rekey/out/lesson-{L:02d}-draft.json', 'w'), ensure_ascii=False, indent=1)
    none = [p['n'] for p in out if p.get('status') == 'untranslated']
    appn = sum(1 for p in out if p.get('status') == 'apparatus')
    joined = sum(1 for p in out if len(p['from']) > 1)
    ck = sum(1 for x in checks if x[0] == L)
    rep.append(f'| {L} | {len(C)} | {len(C)-len(none)-appn} | {appn} | {", ".join(map(str, none)) or "–"} | {joined} | {ck} |')
rep += ['', '## English whose Arabic no longer matches any site paragraph', '',
        'Kept, attached to the neighbouring paragraph. Read these first: the Arabic may have moved to the footnotes or been cut as page furniture.', '']
rep += [f'- L{L} ¶{j} (draft ¶{n}): {e}…' for L, j, n, e in checks]
open('/home/claude/rekey/out/REKEY-REPORT.md', 'w').write('\n'.join(rep) + '\n')
print('\n'.join(rep[:50])); print(len(checks), 'checks')
