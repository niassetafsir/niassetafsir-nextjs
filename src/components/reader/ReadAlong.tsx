'use client';
import { useEffect, useRef, useState } from 'react';

// Read-along for a lesson that has word timings (public/readalong/<id>.json):
// while the recording on the bar above plays (LessonAudioBar sends
// 'lesson-audio-time'), the sentence being heard is shaded and the word marked.
// Tapping an Arabic word opens a card with its meaning, base form and root,
// and can play the recording from that word ('lesson-audio-seek').
// Word order follows the read-along tokenisation: runs of Arabic letters and
// marks, as in scripts that built the timings.

type Data = { t: Record<string, (number | null)[]>; v: [string, string, string, string][]; i: Record<string, number[]> };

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

export default function ReadAlong({ lessonId, onListen }: { lessonId: number; onListen: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [card, setCard] = useState<{ word: string; v: [string, string, string, string] | null; t: number | null } | null>(null);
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
      setCard({ word: sp.textContent || '', v: data.v[Number(sp.dataset.v)] || null, t: sp.dataset.t ? Number(sp.dataset.t) : null });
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
        <dt>Meaning</dt><dd className="ra-card-gl">{gloss || '—'}</dd>
        <dt>Base form</dt><dd dir="rtl" lang="ar" className="ra-card-lem">{lemma || '—'}</dd>
        <dt>Root</dt><dd dir="rtl" lang="ar" className="ra-card-lem">{root || '—'}</dd>
        <dt>Part of speech</dt><dd>{pos || '—'}</dd>
      </dl>
      <div className="ra-card-row">
        {card.t !== null && (
          <button type="button" onClick={() => { const t = card.t as number; close(); window.dispatchEvent(new CustomEvent('lesson-audio-seek', { detail: Math.max(0, t - 0.3) })); }}>
            ▶ Hear from this word
          </button>
        )}
        {rootBW(root) && (
          <a href={`http://ejtaal.net/aa/#bwq=${encodeURIComponent(rootBW(root))}`} target="_blank" rel="noopener noreferrer">Hans Wehr · Lane ↗</a>
        )}
        <button type="button" onClick={close}>Close</button>
      </div>
      <small>The short meaning comes from an automatic Arabic analyser and can miss the sense in context. “Hans Wehr · Lane” opens the root in both dictionaries (Arabic Almanac, ejtaal.net).</small>
    </div>
  );
}
