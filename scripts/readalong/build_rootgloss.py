"""Write public/data/rootgloss.json: a short English sense for each root the word cards show.

The sense is the analyser's own gloss for the root's commonest base form in these
lessons: the plain form-I verb (kafara: "disbelieve", not kaffara or āmana) where the lessons use one,
otherwise the commonest noun or adjective. Pronouns and prefixes are dropped. It names
the root's core meaning for a learner; al-Mufradāt and Lisān give the real account.
Run after build_rootmap.py."""
import json, os, re, collections
R = os.path.join(os.path.dirname(__file__), '..', '..')
rm = json.load(open(f'{R}/public/data/rootmap.json'))
DROP = {'the', 'and', 'and, so', 'while', 'by, with', 'with, by', 'to, for', 'for, to', 'like, such as', 'will',
        'indeed, truly', 'would have', 'so', 'then', 'or', 'he, it', 'it, he', 'it, they, she', 'they', 'they (people)',
        'they (both)', 'they (women)', 'I', 'you', 'we', 'she', 'it, him', 'its, his', 'his, its', 'their', 'our', 'your',
        'my', 'her', 'its, their, her', 'it, them, her', 'them', 'me', 'us', 'two'}
DIAC = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u0640]')
votes = collections.defaultdict(collections.Counter)
for L in range(1, 57):
    fn = f'{R}/public/readalong/{L}.json'
    if not os.path.exists(fn): continue
    d = json.load(open(fn)); n = collections.Counter(i for ids in d['i'].values() for i in ids)
    for i, (lem, root, pos, gl) in enumerate(d['v']):
        if pos not in ('verb', 'noun', 'adjective') or not root: continue
        e = rm.get(f'{root}|{lem}') or rm.get(root)
        real = e and (e[0] or e[1])
        if not real: continue
        g = re.sub(r'\s*<[^>]*>|\s*\([^)]*have\)', '', gl)
        core = [p.strip() for p in g.split(' + ') if p.strip() and p.strip() not in DROP and p.strip() != 'NO ANALYSIS']
        if not core: continue
        sense = ', '.join(dict.fromkeys(core[0].split(', ')[:2]))
        bare = DIAC.sub('', lem)
        form1 = pos == 'verb' and len(bare.replace('ّ', '')) == 3 and 'ّ' not in lem and not re.match('[أآإا]', bare)
        rank = 3 if form1 else 2 if pos == 'verb' else 1
        votes[real][(rank, sense)] += n[i]
# A perfect verb is glossed in the past ("disbelieved"); a root is named by its base
# ("disbelieve"). Prefer a base-form gloss of the same rank; failing that, undo the past.
IRR = {'said': 'say', 'came': 'come', 'went': 'go', 'saw': 'see', 'knew': 'know', 'found': 'find', 'took': 'take',
       'made': 'make', 'gave': 'give', 'was': 'be', 'were': 'be', 'became': 'become', 'did': 'do', 'wrote': 'write',
       'sent': 'send', 'left': 'leave', 'began': 'begin', 'brought': 'bring', 'thought': 'think', 'heard': 'hear',
       'stood': 'stand', 'fell': 'fall', 'rose': 'rise', 'spoke': 'speak', 'told': 'tell', 'held': 'hold'}
def pastlike(x): w = x.split()[0].rstrip(','); return w in IRR or w.endswith('ed')
def unpast(x):
    def one(w):
        if w in IRR: return IRR[w]
        if w.endswith('ied'): return w[:-3] + 'y'
        if re.search(r'([^aeiou])\1ed$', w): return w[:-3]
        if re.search(r'(at|iv|ev|ur|ag|ul|uc|ec|in|ar|ov|os|is|ic|id|ir|ag)ed$', w) or w.endswith('ved'): return w[:-1]
        return w[:-2]
    return ', '.join(' '.join([one(p.split()[0])] + p.split()[1:]) for p in x.split(', '))
# The commonest roots, checked by hand: the analyser's commonest gloss for them is often
# a rare or wrong sense (أمن "insure", نبأ "be remote", أله "deify").
OVERRIDE = json.load(open(os.path.join(os.path.dirname(__file__), 'rootgloss_override.json')))
out = {}
for real, c in votes.items():
    top = max(r for r, _ in c)
    cand = sorted(((n, s) for (r, s), n in c.items() if r == top), reverse=True)
    n0, s0 = cand[0]
    base = [s for n, s in cand if not pastlike(s) and n * 2 >= n0]
    g = s0 if not pastlike(s0) else base[0] if base else unpast(s0)
    out[real] = ', '.join(dict.fromkeys(x.strip() for x in {'is, are': 'be', 'was, were': 'be'}.get(g, g).split(',')))
out.update({k: v for k, v in OVERRIDE.items() if k in out})
json.dump(out, open(f'{R}/public/data/rootgloss.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'roots;', os.path.getsize(f'{R}/public/data/rootgloss.json') // 1024, 'KB')
