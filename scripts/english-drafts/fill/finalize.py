import json, glob
rep = open('out/REKEY-REPORT.md').read()
ops = []
for f in sorted(glob.glob('fill/ops/*.json')): ops += json.load(open(f))
filled = sorted({(L, j) for L, j, op, a, t in ops if op != 'carried'})
carried = sorted({(L, j, t) for L, j, op, a, t in ops if op == 'carried'})
words = sum(len(t.split()) for L, j, op, a, t in ops if op != 'carried')
rep = rep.replace('## English whose Arabic no longer matches', '''## Checked line by line

Every one of the 3,543 draft paragraphs with English is placed, and no word was lost except the term changes. Where both sides cite āyāt, 1,648 of 1,741 paragraphs cite the same one. The rest were read: they are cross-references or Warsh/Ḥafṣ numbering, not misplacement.

## Translated on 26 December to close the gaps

The drafts skipped Arabic the site has, either because the draft was made from a shorter text or because the drafter left a […]. These passages were translated fresh, in the drafts' style and AK's terms (%d words), and are marked `filled` in the data:

%s

Lesson 35 ¶63–64 is the long one: the slander (ifk) and the light verse, Q. 24:11–52, about 5,000 words. Its English stopped at "sixteen verses on her innocence".

Paragraphs whose English already sits in the paragraph next to them (the site split one sentence in two), marked `carried`: %s.

Also applied: where a paragraph's Arabic has ẓ-h-r and neither jalā nor badā, the draft's "appear" is now "show".

## English whose Arabic no longer matches''' % (words, ', '.join(f'L{L} ¶{j}' for L, j in filled), ', '.join(f'L{L} ¶{j}' for L, j, t in carried)), 1)
open('out/REKEY-REPORT.md', 'w').write(rep)
json.dump({L: json.load(open(f'out/lesson-{L:02d}-draft.json')) for L in range(19, 57)}, open('out/lessons-19-56-drafts-rekeyed.json', 'w'), ensure_ascii=False)
out = ['# Fī Riyāḍ al-Tafsīr — English drafts, Lessons 19–56 (re-keyed 26 Dec 2026)', '']
for L in range(19, 57):
    d = json.load(open(f'out/lesson-{L:02d}-draft.json')); out += [f'## Lesson {L} ({d.get("verseRange", "")})', '']
    for p in d['paragraphs']: out += [f'**¶{p["n"]}** ' + (p['en'] if p['en'] else f'[{p.get("status")}]'), '']
open('out/Lessons-19-56-English-rekeyed.md', 'w').write('\n'.join(out))
print(len(filled), words)
