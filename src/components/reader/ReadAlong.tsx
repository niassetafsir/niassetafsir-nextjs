'use client';
import { glossEnglish } from '@/lib/glossEnglish';
import { useEffect, useRef, useState } from 'react';

// Read-along for a lesson that has word timings (public/readalong/<id>.json):
// while the recording on the bar above plays (LessonAudioBar sends
// 'lesson-audio-time'), the sentence being heard is shaded and the word marked.
// Tapping an Arabic word opens a card with its meaning, base form and root,
// and can play the recording from that word ('lesson-audio-seek').
// Word order follows the read-along tokenisation: runs of Arabic letters and
// marks, as in scripts that built the timings.

type Fixed = [string | null, string | null, 1?];
// q: words of a quoted āya, with the Quranic Arabic Corpus root (scripts/readalong/quran_roots.py)
type Data = { t: Record<string, (number | null)[]>; v: [string, string, string, string][]; i: Record<string, number[]>; q?: Record<string, Record<string, Fixed>> };

const RUN = /[ء-يٱؐ-ًؚ-ٰٟۖ-ۭ࣓-ࣿـ]+/g;
const LETTER = /[ء-يٱ]/;

function wrap(div: HTMLElement, d: Data) {
  const p = div.dataset.para as string;
  const times = d.t[p], ids = d.i[p];
  if (!ids) return;
  div.dataset.ra = '1';
  const walker = document.createTreeWalker(div, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  let w = 0, sent = 0, gap = '';
  const spans: HTMLElement[] = [];
  for (const node of nodes) {
    const s = node.data;
    const frag = document.createDocumentFragment();
    let last = 0, any = false, m: RegExpExecArray | null;
    RUN.lastIndex = 0;
    while ((m = RUN.exec(s))) {
      if (!LETTER.test(m[0])) continue;
      any = true;
      if (w > 0 && /[.؟!:؛]/.test(gap + s.slice(last, m.index))) sent++;
      gap = '';
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      const sp = document.createElement('span');
      sp.className = 'ra-w'; sp.textContent = m[0]; sp.dataset.s = `${p}-${sent}`;
      frag.appendChild(sp); spans.push(sp); w++;
      last = m.index + m[0].length;
    }
    if (!any) { gap += s; continue; }
    if (last < s.length) { frag.appendChild(document.createTextNode(s.slice(last))); gap = s.slice(last); }
    node.replaceWith(frag);
  }
  const n = spans.length, k = ids.length;
  spans.forEach((sp, j) => {
    const x = n === k ? j : Math.round(j * (k - 1) / Math.max(n - 1, 1));
    sp.dataset.w = String(x); sp.dataset.v = String(ids[x]);
    const t = times?.[x];
    if (t != null) sp.dataset.t = String(t);
  });
}

// Root letters to the Buckwalter form the Arabic Almanac (ejtaal.net) searches by;
// hamza files under alif there, as in Hans Wehr.
const BW: Record<string, string> = { 'ء': 'A', 'ا': 'A', 'أ': 'A', 'إ': 'A', 'آ': 'A', 'ب': 'b', 'ت': 't', 'ث': 'v', 'ج': 'j', 'ح': 'H', 'خ': 'x', 'د': 'd', 'ذ': '*', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': '$', 'ص': 'S', 'ض': 'D', 'ط': 'T', 'ظ': 'Z', 'ع': 'E', 'غ': 'g', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'و': 'w', 'ي': 'y', 'ى': 'y', 'ؤ': 'w', 'ئ': 'y' };
const rootBW = (r: string) => Array.from(r.replace(/\s+/g, '')).map(c => BW[c] || '').join('');

// Words with a lexical root get the classical entries for that root: al-Rāghib's
// al-Mufradāt (public/data/lex, the Qurʾānic roots) and Ibn Manẓūr's Lisān al-ʿArab
// (public/data/lisan, from the OpenITI text of the Shamela edition). The card's roots
// write every weak letter or hamza as ء; public/data/rootmap.json gives the real root,
// keyed by root, or by root|lemma where the word's own spelling settles it.
// Particles, pronouns and the like get none: a root entry would mislead there.
const NO_ROOT_ENTRY = new Set(['preposition', 'conjunction', 'pronoun', 'demonstrative', 'relative pronoun', 'question word', 'particle', 'negation', 'article', 'interjection', 'part_fut', 'part_voc', 'quantifier', 'abbreviation']);
// A short English sense for each root (scripts/readalong/build_rootgloss.py).
let rootGloss: Promise<Record<string, [string, 'lane' | 'checked']>> | null = null;
let rootMap: Promise<Record<string, [string | null, string | null]>> | null = null;
const getJSON = (u: string) => fetch(u).then(r => (r.ok ? r.json() : null)).catch(() => null);

// One dictionary, folded shut: nothing is downloaded until the reader opens it.
function Entry({ title, load, open, en }: { title: string; load: () => Promise<string | null>; open?: boolean; en?: boolean }) {
  const [text, setText] = useState<string | null | undefined>(undefined);
  const [all, setAll] = useState(false);
  const onToggle = (e: React.SyntheticEvent<HTMLDetailsElement>) => {
    if ((e.currentTarget as HTMLDetailsElement).open && text === undefined) load().then(t => setText(t)).catch(() => setText(null));
  };
  const long = !!text && text.length > 420;
  return (
    <details className="ra-lex" onToggle={onToggle} open={open || undefined}>
      <summary>{title}</summary>
      {text === undefined ? <p className="ra-lex-wait">Loading…</p>
        : text === null ? <p className="ra-lex-wait">No entry for this root.</p>
        : <>
            <p dir={en ? 'ltr' : 'rtl'} lang={en ? 'en' : 'ar'} className={en ? 'ra-lex-en' : undefined}>{(all || !long ? text : text.slice(0, text.lastIndexOf(' ', 420)) + ' …').split(/\[\[|\]\]/).map((x, i) => (i % 2 ? <span key={i} className="ra-lex-note">[{x}]</span> : x))}</p>
            {long && <button type="button" onClick={() => setAll(o => !o)}>{all ? 'Less' : 'Read the whole entry'}</button>}
          </>}
    </details>
  );
}

const realRoot = (root: string, lemma: string, fixed?: Fixed | null) =>
  fixed ? Promise.resolve([fixed[0], fixed[1]] as [string | null, string | null]) : (rootMap ||= getJSON('/data/rootmap.json').then(j => j || {})).then(m => (m[`${root}|${lemma}`] || m[root] || [null, null]) as [string | null, string | null]);

function Lexicons({ root, lemma, pos, fixed }: { root: string; lemma: string; pos: string; fixed?: Fixed | null }) {
  if (!fixed && (!root || NO_ROOT_ENTRY.has(pos))) return null;
  const muf = async () => {
    const [lx] = await realRoot(root, lemma, fixed); if (!lx) return null;
    const g: string | undefined = (await getJSON(`/data/lex/${lx}.json`))?.mufradat?.gloss;
    if (!g) return null;
    return /[.،؛:\]﴾»)]\s*$/.test(g) ? g : g.replace(/\s*\S*$/, '') + ' … (opening of the entry)';
  };
  const lis = async () => {
    const [, ls] = await realRoot(root, lemma, fixed); if (!ls) return null;
    const b = await getJSON(`/data/lisan/${ls}.json`); if (!b?.text) return null;
    return b.text + (b.full > b.text.length ? ' … (the entry continues in the full Lisān)' : '');
  };
  const lane = async () => {
    const [lx, ls] = await realRoot(root, lemma, fixed); const k = lx || ls; if (!k) return null;
    const b = await getJSON(`/data/lane/${k}.json`); if (!b?.text) return null;
    return b.text + (b.full > b.text.length ? ' … (the entry continues in Lane’s Lexicon)' : '');
  };
  return (
    <div className="ra-lexs" key={`${root}|${lemma}|${fixed?.[0]}`}>
      <Entry title="Lane, Arabic-English Lexicon" load={lane} open={!!fixed?.[2]} en />
      <Entry title="al-Rāghib, al-Mufradāt" load={muf} />
      <Entry title="Ibn Manẓūr, Lisān al-ʿArab" load={lis} />
    </div>
  );
}

// The root as the lexicons file it (ق و ل, not the analyser's ق ء ل).
function Root({ root, lemma, pos, fixed }: { root: string; lemma: string; pos: string; fixed?: Fixed | null }) {
  const [r, setR] = useState<string | null>(null);
  const [sense, setSense] = useState<[string, 'lane' | 'checked'] | null>(null);
  useEffect(() => {
    let live = true; setR(null); setSense(null);
    if (fixed || (root && !NO_ROOT_ENTRY.has(pos))) realRoot(root, lemma, fixed).then(([lx, ls]) => {
      const k = lx || ls; if (!live || !k) return;
      setR(Array.from(k).join(' '));
      (rootGloss ||= getJSON('/data/rootgloss.json').then(j => j || {})).then(g => { if (live && g[k]) setSense(g[k]); });
    });
    return () => { live = false; };
  }, [root, lemma, pos, fixed]);
  return <>{r || root || '—'}{sense && <span className="ra-card-sense" dir="ltr" lang="en">{sense[0]}<small> — {sense[1] === 'lane' ? 'Lane' : 'checked'}</small></span>}</>;
}

export default function ReadAlong({ lessonId, onListen }: { lessonId: number; onListen: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [card, setCard] = useState<{ word: string; v: [string, string, string, string] | null; t: number | null; q: Fixed | null } | null>(null);
  const picked = useRef<HTMLElement | null>(null);
  const listen = useRef(onListen);
  listen.current = onListen;

  useEffect(() => {
    let live = true;
    fetch(`/readalong/${lessonId}.json`).then(r => (r.ok ? r.json() : null)).then(j => { if (live && j) setData(j); }).catch(() => {});
    return () => { live = false; };
  }, [lessonId]);

  // Wrap every Arabic passage on screen, now and whenever the reader re-renders.
  useEffect(() => {
    if (!data) return;
    // The reader can re-set a passage's HTML (folds re-opening, page turns); re-mark any that lost its words.
    const run = () => document.querySelectorAll<HTMLElement>('.br-ar[data-para]').forEach(el => { if (!el.querySelector('.ra-w')) wrap(el, data); });
    run();
    const mo = new MutationObserver(run);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [data]);

  // Follow the recording.
  useEffect(() => {
    if (!data) return;
    const flat: [number, string, number][] = [];
    for (const [p, ts] of Object.entries(data.t)) ts.forEach((t, i) => { if (t != null) flat.push([t, p, i]); });
    flat.sort((a, b) => a[0] - b[0]);
    let cur: HTMLElement | null = null, sent: HTMLElement[] = [], key = '', opened = false, userAt = 0;
    const onUser = () => { userAt = Date.now(); };
    const onTime = (e: Event) => {
      const t = (e as CustomEvent<number>).detail;
      if (!opened) { opened = true; listen.current(); }
      let lo = 0, hi = flat.length - 1, r = -1;
      while (lo <= hi) { const m = (lo + hi) >> 1; if (flat[m][0] <= t) { r = m; lo = m + 1; } else hi = m - 1; }
      // Before the first timed word, or long past the last one heard (the recording is in a
      // stretch no paragraph is timed for): light nothing, rather than a word he has left behind.
      if (r < 0 || t - flat[r][0] > 12) {
        if (cur) { cur.classList.remove('ra-on'); sent.forEach(x => x.classList.remove('ra-s')); cur = null; sent = []; key = ''; }
        return;
      }
      const [, p, w] = flat[r];
      const k = `${p}:${w}`;
      if (k === key && cur?.isConnected) return;
      const sp = document.querySelector<HTMLElement>(`.br-ar[data-para="${p}"] .ra-w[data-w="${w}"]`);
      if (!sp) return;
      key = k;
      cur?.classList.remove('ra-on'); cur = sp; sp.classList.add('ra-on');
      if (sent[0]?.dataset.s !== sp.dataset.s || !sent[0]?.isConnected) {
        sent.forEach(x => x.classList.remove('ra-s'));
        sent = Array.from(document.querySelectorAll<HTMLElement>(`.ra-w[data-s="${sp.dataset.s}"]`));
        sent.forEach(x => x.classList.add('ra-s'));
      }
      if (Date.now() - userAt > 4000) {
        const b = sp.getBoundingClientRect();
        if (b.top < 110 || b.bottom > window.innerHeight - 60) sp.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    };
    window.addEventListener('lesson-audio-time', onTime);
    window.addEventListener('wheel', onUser, { passive: true });
    window.addEventListener('touchmove', onUser, { passive: true });
    return () => {
      window.removeEventListener('lesson-audio-time', onTime);
      window.removeEventListener('wheel', onUser);
      window.removeEventListener('touchmove', onUser);
    };
  }, [data]);

  // Tap a word: its card.
  useEffect(() => {
    if (!data) return;
    const onClick = (e: MouseEvent) => {
      const sp = (e.target as HTMLElement).closest?.('.ra-w') as HTMLElement | null;
      if (!sp || window.getSelection()?.toString()) return;
      window.dispatchEvent(new Event('lesson-audio-pause'));
      picked.current?.classList.remove('ra-pick');
      picked.current = sp; sp.classList.add('ra-pick');
      const para = sp.closest<HTMLElement>('.br-ar[data-para]')?.dataset.para;
      const q = (para && sp.dataset.w && data.q?.[para]?.[sp.dataset.w]) || null;
      setCard({ word: sp.textContent || '', v: data.v[Number(sp.dataset.v)] || null, t: sp.dataset.t ? Number(sp.dataset.t) : null, q });
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); };
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => { picked.current?.classList.remove('ra-pick'); picked.current = null; setCard(null); };

  if (!card) return null;
  const [lemma, root, pos, gloss] = card.v || ['', '', '', ''];
  return (
    <div className="ra-card" role="dialog" aria-label="Word" dir="ltr">
      <div className="ra-card-ar" dir="rtl" lang="ar">{card.word}</div>
      <dl>
        <dt>Meaning</dt><dd className="ra-card-gl">{card.q?.[2] ? <em>In this āya the word is from another root than the automatic reading gave; Lane below gives its senses.</em> : glossEnglish(gloss, pos, card.word) || '—'}</dd>
        <dt>Root</dt><dd dir="rtl" lang="ar" className="ra-card-lem"><Root root={root} lemma={lemma} pos={pos} fixed={card.q} />{card.q && <small className="ra-card-src" dir="ltr"> Qurʾānic Arabic Corpus</small>}</dd>
      </dl>
      <details className="ra-lex">
        <summary>Base form and part of speech</summary>
        <dl>
          <dt>Base form</dt><dd dir="rtl" lang="ar" className="ra-card-lem">{lemma || '—'}</dd>
          <dt>Part of speech</dt><dd>{pos || '—'}</dd>
        </dl>
      </details>
      <Lexicons root={root} lemma={lemma} pos={pos} fixed={card.q} />
      <div className="ra-card-row">
        {card.t !== null && (
          <button type="button" onClick={() => { const t = card.t as number; close(); window.dispatchEvent(new CustomEvent('lesson-audio-seek', { detail: Math.max(0, t - 0.3) })); }}>
            ▶ Play from this word
          </button>
        )}
        {rootBW(card.q?.[0] || root) && (
          <a href={`http://ejtaal.net/aa/#bwq=${encodeURIComponent(rootBW(card.q?.[0] || root))}`} target="_blank" rel="noopener noreferrer">Hans Wehr · Lane ↗</a>
        )}
        <button type="button" onClick={close}>Close</button>
      </div>
      <details className="ra-lex ra-lex-about">
        <summary>About these meanings</summary>
        <small>The short meaning comes from an automatic Arabic analyser and can miss the sense in context. In a quoted āya the root is the Qurʾānic Arabic Corpus’s, tagged by hand; elsewhere it is the analyser’s, matched to its entry in al-Mufradāt and Lisān al-ʿArab the same way. The English under the root is the opening sense of Lane’s Arabic-English Lexicon, often the root’s first, physical sense; open “Lane” for the whole entry, where the Qurʾānic senses follow. “Hans Wehr · Lane” opens the root in those dictionaries at the Arabic Almanac (ejtaal.net).</small>
      </details>
    </div>
  );
}
