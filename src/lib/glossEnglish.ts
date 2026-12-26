// Turn the analyser's gloss into plain English for the word card.
// camel-tools writes a word as its pieces, prefix first, joined by " + ":
//   "said + he, it <verb>"          → he said
//   "he, it + say"                  → he says        (subject first: imperfect)
//   "and + the + earth, territory"  → and the earth, territory
//   "lord, master + our"            → our lord, master
//   "with, at + it, him"            → with him
// It only rearranges the pieces and picks one pronoun reading; it adds no meaning.

const PREFIX: Record<string, string> = {
  'and': 'and', 'and, so': 'and so', 'while': 'and', 'the': 'the', 'by, with': 'by', 'with, by': 'with',
  'to, for': 'to', 'for, to': 'for', 'like, such as': 'like', 'will': 'will', 'indeed, truly': 'truly',
  'would have': 'would have', 'so': 'so', 'then': 'then', 'or': 'or', 'as for': 'as for',
};
const SUBJ: Record<string, string> = {
  'he, it': 'he', 'it, he': 'it', 'it, they, she': 'she', 'they': 'they', 'they (people)': 'they',
  'they (both)': 'the two', 'they (women)': 'they', 'I': 'I', 'you': 'you', 'you (two)': 'you two',
  'you (both)': 'you two', 'you (people)': 'you', 'we': 'we', 'she': 'she',
};
const POSS: Record<string, string> = {
  'its, his': 'his', 'his, its': 'his', 'it, him': 'his', 'their': 'their', 'our': 'our', 'your': 'your',
  'my': 'my', 'her': 'her', 'its, their, her': 'her', 'it, them, her': 'her', 'them': 'their', 'me': 'my',
  'your two': 'your', 'their (two)': 'their', 'us': 'our', 'you': 'your',
};
const OBJ: Record<string, string> = {
  'it, him': 'him', 'its, his': 'him', 'his, its': 'him', 'them': 'them', 'it, them, her': 'her',
  'its, their, her': 'her', 'her': 'her', 'me': 'me', 'us': 'us', 'you': 'you', 'my': 'me', 'our': 'us',
  'your': 'you', 'their': 'them',
};
const IRR: Record<string, string> = {
  say: 'said', come: 'came', go: 'went', see: 'saw', know: 'knew', find: 'found', take: 'took', make: 'made',
  give: 'gave', be: 'was', become: 'became', do: 'did', write: 'wrote', eat: 'ate', send: 'sent', leave: 'left',
  begin: 'began', bring: 'brought', think: 'thought', hear: 'heard', sit: 'sat', stand: 'stood', fall: 'fell',
  rise: 'rose', speak: 'spoke', tell: 'told', get: 'got', hold: 'held', keep: 'kept', put: 'put', set: 'set',
  read: 'read', run: 'ran', win: 'won', lose: 'lost', buy: 'bought', sell: 'sold', meet: 'met', pay: 'paid',
  lead: 'led', feel: 'felt', build: 'built', spend: 'spent', forgive: 'forgave', forget: 'forgot', hide: 'hid',
  grow: 'grew', throw: 'threw', fly: 'flew', drink: 'drank', swear: 'swore', strike: 'struck', choose: 'chose',
  bear: 'bore', wear: 'wore', break: 'broke', understand: 'understood', overcome: 'overcame', withdraw: 'withdrew',
  arise: 'arose', seek: 'sought', teach: 'taught', catch: 'caught', fight: 'fought', lay: 'laid', lie: 'lay',
  shine: 'shone', sleep: 'slept', steal: 'stole', swim: 'swam', tear: 'tore', wake: 'woke', weep: 'wept',
  bind: 'bound', bite: 'bit', blow: 'blew', dig: 'dug', draw: 'drew', drive: 'drove', feed: 'fed', hang: 'hung',
  hit: 'hit', hurt: 'hurt', let: 'let', mean: 'meant', ride: 'rode', shake: 'shook', shoot: 'shot', shut: 'shut',
  sing: 'sang', sink: 'sank', spread: 'spread', stick: 'stuck', strive: 'strove', befall: 'befell', descend: 'descended',
  have: 'had', can: 'could', will: 'would', may: 'might', shall: 'should', slay: 'slew', undertake: 'undertook',
};
const isVowel = (c: string) => 'aeiou'.includes(c);
function past(w: string): string {
  if (IRR[w]) return IRR[w];
  if (/ed$/.test(w) || /^(was|were|said|did)$/.test(w)) return w;
  if (/e$/.test(w)) return w + 'd';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ied';
  if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w)) return w + w.slice(-1) + 'ed';
  return w + 'ed';
}
function third(w: string): string {
  if (w === 'be') return 'is';
  if (w === 'have') return 'has';
  if (/^(can|will|may|must|shall)$/.test(w)) return w;
  if (/(s|sh|ch|x|z|o)$/.test(w)) return w + 'es';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
// "be raised, be exalted" → apply f to the first word of each sense, keep at most two senses
const senses = (core: string, f: (w: string) => string) =>
  core.split(/,\s*/).slice(0, 2).map(s => { const [a, ...b] = s.split(' '); return [f(a), ...b].join(' '); }).join(', ');

// The word as printed, unvowelled, without a leading wa-/fa-.
const bare = (w: string) => w.replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640]/g, '').replace(/^[وف](?=..)/, '');

export function glossEnglish(raw: string, pos: string, word = ''): string {
  let g = raw.replace(/\s*<[^>]*>/g, '').replace(/\s*\([^)]*have\)/g, '').replace(/\s+/g, ' ').replace(/(\s*\+\s*)+$/, '').trim();
  if (!g || g === 'NO ANALYSIS') return '';
  let parts = g.split(' + ').map(p => p.trim()).filter(Boolean);
  const pre: string[] = [];
  if (parts[0] === 'would have') parts[0] = /^ل[\u0650]/.test(word.replace(/^[وف][\u064e]?/, '')) ? 'so that' : 'truly';
  if (pos === 'noun' && parts[parts.length - 1] === 'verb') parts[parts.length - 1] = 'act, deed (in grammar: verb)';
  while (parts.length > 1 && (PREFIX[parts[0]] !== undefined || parts[0] === 'so that' || parts[0] === 'truly')) { const x = parts.shift() as string; pre.push(PREFIX[x] ?? x); }
  parts = parts.filter(p => p !== 'two' || parts.length === 1);
  if (!parts.length) return pre.join(' ');
  const lead = pre.length ? pre.join(' ') + ' ' : '';
  if (pre.length && parts.length === 1 && OBJ[parts[0]] !== undefined && pos !== 'verb') return lead + OBJ[parts[0]];
  if (pos === 'verb') {
    // "he, it … it, him": subject and object in one piece
    const split = (p: string) => (p.includes('…') ? p.split('…').map(x => x.trim()) : [p]);
    let subj = '', obj = '', core = '', present = false;
    if (SUBJ[parts[0]] !== undefined && parts.length > 1) { present = true; subj = SUBJ[parts[0]]; core = parts[1]; parts = parts.slice(2); }
    else { core = parts[0]; parts = parts.slice(1); }
    for (const p of parts) for (const q of split(p)) {
      if (!subj && SUBJ[q] !== undefined) subj = SUBJ[q];
      else if (OBJ[q] !== undefined) obj = OBJ[q];
    }
    // Only a verb the analyser tags <verb> carries a perfect-tense subject suffix;
    // "that, indeed + it, he" is the particle anna with its pronoun.
    const looksPast = (w: string) => /ed$/.test(w) || Object.values(IRR).includes(w);
    if (!subj || (!present && !/<verb>/.test(raw) && !g.includes('…') && !looksPast(core.split(/[ ,]/)[0]))) return lead + core + (subj ? ' ' + subj : '');
    const he = /^(he|she|it)$/.test(subj), sing = he || subj === 'I';
    if (/^(was, were|is, are|is not, are not)$/.test(core)) {
      const be = core.startsWith('was') ? (sing ? 'was' : 'were') : subj === 'I' ? 'am' : he ? 'is' : 'are';
      return `${lead}${subj} ${be}${core.includes('not') ? ' not' : ''}`;
    }
    // "say + you": qul, an order, unless the word carries the -ta of qulta
    if (!present && subj === 'you' && word && !/ت(م|ما|ن)?$/.test(bare(word))) return `${lead}${core.split(/,\s*/)[0]}!`;
    if (/^be said/.test(core) && he) return `${lead}it ${present ? 'is' : 'was'} said`;
    const verb = present ? (he ? senses(core, third) : core.split(/,\s*/).slice(0, 2).join(', '))
                         : senses(core, past);
    return `${lead}${subj} ${verb}${obj ? ' ' + obj : ''}`;
  }
  const core = parts[0];
  const rest = parts.slice(1);
  const pron = rest.find(p => POSS[p] !== undefined || OBJ[p] !== undefined || SUBJ[p] !== undefined);
  if (!pron) return lead + [core, ...rest].join(' ');
  // anna/inna/ka-anna + pronoun: "that you", not "your that"
  if (pos === 'conjunction' || pos === 'particle') return `${lead}${core.split(/,\s*/)[0]} ${SUBJ[pron] || OBJ[pron]}`;
  const OF: Record<string, string> = { 'not, other': 'other than', 'some, part of': 'some of', 'every, all': 'all of', 'same, like': 'like', 'self, same': 'himself' };
  if (OF[core]) return core === 'self, same' ? `${lead}${(OBJ[pron] || 'him')}self`.replace('himself', 'himself').replace('themself', 'themselves').replace('usself', 'ourselves').replace('youself', 'yourself').replace('meself', 'myself') : `${lead}${OF[core]} ${OBJ[pron] || POSS[pron]}`;
  if (pos === 'preposition' || pos === 'adverb' || /^(with|at|on|in|from|to|for|about|between|after|before|by)\b/.test(core))
    return `${lead}${core.split(/,\s*/)[0]} ${OBJ[pron] || POSS[pron]}`;
  return `${lead}${POSS[pron] || OBJ[pron]} ${core}`.replace(/\bthe (our|their|his|her|your|my) /, '$1 ');
}
