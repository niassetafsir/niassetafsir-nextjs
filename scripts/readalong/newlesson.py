"""Start the read-along for a lesson that has none yet: writes
public/readalong/L.json (glossary, no times) and an empty entry in
src/data/audioTimings.json. Then time it with refit.py, one call per recording.
Usage: newlesson.py L   (needs the camel-tools data, see README Setup)"""
import sys, json, os, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from verify import R
L = int(sys.argv[1]); d = tempfile.mkdtemp()
json.dump({}, open(f'{d}/w.json', 'w'))
subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build_readalong.py'),
                f'{R}/src/data/lessons/{L:02d}.json', f'{d}/w.json', d, f'{R}/public/readalong/{L}.json'], check=True)
at = json.load(open(f'{R}/src/data/audioTimings.json'))
at.setdefault(str(L), {'source': 'Transcript of the Arabic recording matched to the printed text, Dec 2026; start times in seconds', 'starts': {}})
json.dump(dict(sorted(at.items(), key=lambda kv: int(kv[0]))), open(f'{R}/src/data/audioTimings.json', 'w'), ensure_ascii=False, indent=2)
print('started', L)
