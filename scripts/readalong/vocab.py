"""Gloss every word of a lesson with CALIMA-MSA (camel-tools) + MLE disambiguation.
Writes vocab.json: {"v": [[lemma, root, pos, gloss], ...], "p": {para: [vocabIndex per word]}}
Word order per paragraph matches the read-along tokenisation (preview/data.json)."""
import json, re
from camel_tools.morphology.database import MorphologyDB
from camel_tools.morphology.analyzer import Analyzer
from camel_tools.disambig.mle import MLEDisambiguator

an = Analyzer(MorphologyDB('/home/claude/camel/morphology.db', 'a'), backoff='NOAN_PROP')
mle = MLEDisambiguator(an, mle_path='/home/claude/camel/mle/model.json')
DIAC = re.compile(r"[ؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]")
POS = {'noun': 'noun', 'verb': 'verb', 'adj': 'adjective', 'noun_prop': 'proper noun', 'prep': 'preposition',
       'conj': 'conjunction', 'pron': 'pronoun', 'pron_rel': 'relative pronoun', 'pron_dem': 'demonstrative',
       'part_neg': 'negation', 'part': 'particle', 'adv': 'adverb', 'adv_rel': 'adverb', 'adv_interrog': 'question word',
       'conj_sub': 'conjunction', 'part_verb': 'particle', 'part_focus': 'particle', 'noun_num': 'number',
       'adj_comp': 'comparative', 'verb_pseudo': 'verb', 'interj': 'interjection', 'abbrev': 'abbreviation',
       'noun_quant': 'quantifier', 'part_interrog': 'question word', 'part_restrict': 'particle', 'part_det': 'article'}

def clean_gloss(g):
    g = re.sub(r"\[[^\]]*\]", "", g or "")
    g = g.replace("_<verb>_", " … ").replace("_", " ")
    parts = [p.replace(";", ", ").strip(" +") for p in g.split("+") if p.strip(" +")]
    return " + ".join(parts).strip()

# House renderings (AK, Dec 2026): insān "human", bashar "fleshly one", ādamī "Ādamī".
def house_gloss(lex, g):
    if lex.startswith('إِنْسان'):
        g = g.replace('human beings', 'humans').replace('human being', 'human')
    elif lex == 'بَشَر':
        g = g.replace('mankind', 'fleshly one(s)').replace('human beings', 'fleshly ones').replace('human being', 'fleshly one')
    elif lex.startswith('آدَمِيّ'):
        parts = g.split(' + '); parts[-1] = 'Ādamī'; g = ' + '.join(parts)
    return g

import sys
data = json.load(open(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/preview/data.json'))
vocab, vidx, out = [], {}, {}
for pi, p in enumerate(data['paras']):
    toks = [DIAC.sub('', s).replace('ٱ', 'ا') for s, w in p['s'] if w >= 0]
    if not toks: continue
    res = mle.disambiguate(toks)
    ids = []
    for tok, r in zip(toks, res):
        a = r.analyses[0].analysis if r.analyses else {}
        lex = a.get('lex', tok); root = (a.get('root') or '').replace('#', 'ء').replace('.', ' ')
        if root in ('NTWS', 'PUNC', 'DIGIT', 'FOREIGN'): root = ''
        item = (lex, root.strip(), POS.get(a.get('pos', ''), a.get('pos', '')), house_gloss(lex, clean_gloss(a.get('gloss', ''))))
        if item not in vidx: vidx[item] = len(vocab); vocab.append(list(item))
        ids.append(vidx[item])
    out[str(pi)] = ids
json.dump({"v": vocab, "p": out}, open(sys.argv[2] if len(sys.argv) > 2 else '/home/claude/vocab.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(vocab), 'entries;', sum(len(v) for v in out.values()), 'words')
