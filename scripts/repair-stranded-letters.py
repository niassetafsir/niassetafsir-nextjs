"""The stranded single letters ه، ن، ا، ل that remain after the citation repair —
95 on 26 December, each read in its passage. They are three things:

1. A misread bracket: the scan prints ")" or "(" as ه or ا where a vowelled
   Qurʾānic lemma meets the compiler's unvowelled gloss —
   "(وَأَصْلَحَ ه عمله" is "(وَأَصْلَحَ) عمله". → R (closer) or O (opener).
2. The tail of a word the scan broke, where the āya gives the word —
   "خِزْيࣱ (هِ اِ۬لْحَيَوٰةِ" is فِے (Q 2:85); "( نَ يَاتِے اِ۬للَّهُ" is فَسَوْفَ (Q 5:54).
   → W:<word>.
3. Noise beside punctuation or at a paragraph's end — "على جواز الخمر ا قالوا". → D.

Left as they are: letters named as letters (عرفت "ه", "ك" إشارة إلى الكافي, the
muqaṭṭaʿa ن), بيان ل "ما", the ه of ضمير الشأن, and nine lines the OCR wrecked
past repair (L14 ¶58, L33 ¶28/¶77, L45 ¶88, L48 ¶54, L55 ¶41 …), which need the
printed page. Positions are (lesson, raw line of arabicBody, k-th
stranded letter in it); the script checks the letter before changing it."""
import json, re, sys
WRITE = '--write' in sys.argv
LET = re.compile(r'(?<![\u0600-\u06ff])([هنال])[\u064b-\u0652]*(?![\u0600-\u06ff])')
FIX = {
 (4,42,0):'W:فِے', (7,63,0):'R', (9,53,0):'W:إِلَّا', (11,48,0):'D', (12,49,0):'R', (13,65,0):'R',
 (13,110,0):'W:في', (13,120,0):'R', (14,32,0):'R', (14,54,0):'W:مِنَ', (14,70,0):'W:فَسَوْفَ', (14,80,0):'D',
 (15,37,0):'D', (15,38,0):'D', (15,38,1):'D', (16,4,0):'R', (17,3,0):'W:نَزَّلْنَآ',
 (22,2,0):'D', (22,46,0):'W:في', (24,15,0):'W:قُلْ', (24,21,0):'D', (24,67,0):'W:لِلهِ', (27,91,0):'D',
 (29,45,0):'D', (29,86,0):'R', (29,105,0):'O', (30,16,0):'W:أَن', (31,41,0):'W:إِلَّآ', (32,71,0):'D',
 (32,87,0):'O', (33,37,0):'R', (33,50,0):'D', (33,50,1):'W:لِے', (34,44,0):'W:فِے', (34,75,0):'R',
 (34,97,0):'W:لَهُوَ', (35,4,0):'W:إِنَّ', (36,56,0):'D', (37,88,0):'D', (38,10,0):'W:بَلْ', (39,66,0):'D',
 (39,88,0):'D', (40,21,0):'D', (40,41,0):'R', (41,74,0):'D', (41,103,0):'D', (43,3,0):'D',
 (43,64,0):'W:لِے', (43,64,1):'W:لِے', (46,34,0):'D', (46,43,0):'D', (47,17,0):'D', (47,56,0):'D',
 (49,81,0):'O', (50,73,0):'D', (50,83,0):'D', (52,52,0):'D', (53,48,0):'D', (53,74,0):'D',
 (53,84,0):'R', (53,96,0):'R', (54,78,0):'D', (55,43,0):'D', (6,0,0):'D',
}
done = 0
for L in sorted({k[0] for k in FIX}):
    fn = f'src/data/lessons/{L:02d}.json'; raw = open(fn).read(); d = json.loads(raw)
    lines = d['arabicBody'].split('\n'); nb = [i for i, l in enumerate(lines) if l.strip()]
    for pi in sorted({k[1] for k in FIX if k[0] == L}):
        li = pi; p = lines[li]; ms = list(LET.finditer(p))
        for k in sorted([k[2] for k in FIX if k[0] == L and k[1] == pi], reverse=True):
            m = ms[k]; act = FIX[(L, pi, k)]
            new = {'R': ')', 'O': '(', 'D': ''}.get(act) if not act.startswith('W:') else act[2:]
            s, e = m.start(), m.end()
            if act == 'D':     # take the space on one side with it
                if e < len(p) and p[e] == ' ': e += 1
                elif s > 0 and p[s - 1] == ' ': s -= 1
            elif act == 'R' and s > 0 and p[s - 1] == ' ': s -= 1        # "word )" → "word)"
            elif act == 'O' and e < len(p) and p[e] == ' ': e += 1        # "( word" → "(word"
            print(f'L{L} ¶{pi} {act:12s} …{p[max(0, s - 25):e + 25]}…')
            p = p[:s] + new + p[e:]; done += 1
        lines[li] = p
    if WRITE:
        d['arabicBody'] = '\n'.join(lines)
        json.dump(d, open(fn, 'w'), ensure_ascii=False, indent=2 if raw.startswith('{\n  ') else None)
print(done, 'repaired', 'written' if WRITE else '(dry run)')
