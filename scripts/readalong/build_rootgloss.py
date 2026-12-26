"""Write public/data/rootgloss.json: the English sense shown under a word card's root.

Only sourced or checked senses are shown:
- "checked": AK's verdicts from the review sheet, in rootgloss_checked.json
  ({root: sense}); these win.
- "lane": the opening sense of the root in Lane's Arabic-English Lexicon
  (scripts/readalong/lane/lane_first.json, built by lane_extract.py from the
  laneslexicon/xml TEI). Lane gives the root's first, often physical, sense
  (كفر "he veiled, concealed, hid, or covered"), not always the Qurʾānic one.
A root with neither shows no English: an analyser's guess is not shown.
rootgloss_draft.json holds the hand-written first draft that went to review; it is
not published. Run after build_rootmap.py."""
import json, os, re
D = os.path.dirname(__file__); R = os.path.join(D, '..', '..')
lane = json.load(open(f'{D}/lane/lane_first.json'))
checked = json.load(open(f'{D}/rootgloss_checked.json'))
rm = json.load(open(f'{R}/public/data/rootmap.json'))
BW = dict(zip('بتثجحخدذرزسشصضطظعغفقكلمنهوي', 'btvjHxd*rzs$SDTZEgfqklmnhwy'))
H = set('ءأإآؤئ')
def keys(r):
    """Lane's spellings of a root, likeliest first. A doubled root is filed by its two
    letters (ربب under rb); a hamza is A at the start and A^ inside; a final weak
    letter is Y, w or y, and a final alif or alif maqṣūra may stand for either."""
    rs = [r]
    if len(r) == 3 and r[1] == r[2]: rs.insert(0, r[:2])
    out = []
    for rr in rs:
        cur = ['']
        for i, c in enumerate(rr):
            last = i == len(rr) - 1
            if c in H: opts = ['A'] if i == 0 else ['A^', 'A']
            elif c == 'ا': opts = ['A'] if i == 0 else (['w', 'Y', 'A^', 'y'] if last else ['w', 'y', 'A^', 'A'])
            elif c == 'ى': opts = ['Y', 'w', 'y']
            elif c == 'ي': opts = ['Y', 'y'] if last else ['y']
            elif c == 'و': opts = ['w', 'Y'] if last else ['w']
            elif c == 'ة': opts = ['h']
            else: opts = [BW.get(c, '')]
            cur = [o + p for o in cur for p in opts]
        out += cur
    return out
def clean(s):
    s = re.sub(r'\(\s*[,;]?\s*\)', '', s); s = re.sub(r'\s+([,.;])', r'\1', s); s = re.sub(r',\s*,', ',', s)
    s = re.sub(r'\s+', ' ', s).strip(' ,;')
    s = re.sub(r'\bGod\b', 'Allah', s)   # AK: Allah, never God, on his site
    if len(s) > 110: s = s[:s.rfind(' ', 0, 110)].rstrip(' ,;') + ' …'
    return s
roots = {r for v in rm.values() for r in v if r}
out = {}
for r in sorted(roots):
    if r in checked: out[r] = [checked[r], 'checked']; continue
    for k in keys(r):
        if k in lane: out[r] = [clean(lane[k]), 'lane']; break
json.dump(out, open(f'{R}/public/data/rootgloss.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'of', len(roots), 'roots;', sum(v[1] == 'checked' for v in out.values()), 'checked')
