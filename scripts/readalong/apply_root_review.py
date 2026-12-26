"""Fold AK's verdicts from the root-meaning review sheet into rootgloss_checked.json.
Usage: python3 scripts/readalong/apply_root_review.py review.csv   (the Sheet exported as CSV)
Verdict OK → the "Site meaning now" column; Fix → "Correct meaning"; Use Lane → left to
Lane (no entry). Then run build_rootgloss.py."""
import csv, json, os, sys
D = os.path.dirname(__file__); f = f'{D}/rootgloss_checked.json'
checked = json.load(open(f)); n = 0
for r in csv.DictReader(open(sys.argv[1], encoding='utf-8-sig')):
    root = r['Root'].replace(' ', ''); v = (r.get('Your verdict') or '').strip()
    if v == 'OK': checked[root] = r['Site meaning now'].strip(); n += 1
    elif v == 'Fix' and r.get('Correct meaning (if Fix)', '').strip(): checked[root] = r['Correct meaning (if Fix)'].strip(); n += 1
    elif v == 'Use Lane': checked.pop(root, None)
json.dump(checked, open(f, 'w'), ensure_ascii=False, indent=0, sort_keys=True)
print(n, 'verdicts applied;', len(checked), 'roots checked')
