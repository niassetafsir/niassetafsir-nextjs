'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import ReadAloud from './ReadAloud';
import { fmt as fmtTime } from './LessonPlayer';
import ReadAlong from './ReadAlong';
import LessonPlayer from './LessonPlayer';
import { AUDIO_MAP, LESSON_SURA } from '../LessonAudioBar';
import Link from 'next/link';

/**
 * BookReader: the lesson text set like the printed translation and read a page
 * at a time, as on usul.ai. AK, 28 Nov 2026: "less buttons and clicks", "give
 * the reader the choice", collapses wherever possible, and a site that reads
 * like the book.
 *
 * - The text is cut into pages of roughly equal length, never inside a block.
 *   ?page=N addresses a page; ?para= and ?verse= open the page that holds it.
 * - "Show whole lesson" turns paging off (remembered per browser).
 * - Arrow keys and a horizontal swipe turn the page.
 * - In a translated lesson the Arabic of each passage sits folded under its
 *   English; one setting opens them all.
 * - One quiet menu per passage: copy, cite, share.
 */

export interface ReaderBlock {
  /** Arabic paragraph indices, for anchors (#ar-para-N) and ?para= links. */
  arIdx: number[];
  /** Arabic paragraphs, already marked up on the server. Empty when withheld. */
  ar: string[];
  /** English paragraphs, already marked up on the server. Empty when none. */
  en: string[];
}

interface Props {
  lessonId: number;
  blocks: ReaderBlock[];
  /** True when the lesson has an English translation. */
  translated: boolean;
  /** paraIndex for each of the lesson's own verses, for ?verse= links. */
  verseParas: Record<string, number>;
  prevId?: number | null;
  nextId?: number | null;
  /** Shown above the text on every page of a translated lesson. */
  draftNotice?: boolean;
  /** The lesson has word timings and glosses in public/readalong/<id>.json. */
  readAlong?: boolean;
  /** Seconds into the recording where each paragraph (by paraIndex) begins. */
  audioStarts?: Record<string, number>;
}

const WORDS_PER_PAGE = 1400;
const AR_CHARS_PER_PAGE = 8000;

function weight(b: ReaderBlock, translated: boolean): number {
  if (translated && b.en.length) return b.en.join(' ').replace(/<[^>]+>/g, '').split(/\s+/).length;
  const ar = b.ar.join(' ').replace(/<[^>]+>/g, '').length;
  return translated ? ar / 6 : ar;
}

function paginate(blocks: ReaderBlock[], translated: boolean): number[][] {
  const limit = translated ? WORDS_PER_PAGE : AR_CHARS_PER_PAGE;
  const pages: number[][] = [];
  let cur: number[] = [];
  let w = 0;
  blocks.forEach((b, i) => {
    const bw = weight(b, translated);
    if (cur.length && w + bw > limit * 1.15) { pages.push(cur); cur = []; w = 0; }
    cur.push(i); w += bw;
  });
  if (cur.length) pages.push(cur);
  return pages;
}

function plain(html: string): string {
  if (typeof document === 'undefined') return html.replace(/<[^>]+>/g, '');
  const d = document.createElement('div');
  d.innerHTML = html;
  return (d.textContent || '').replace(/\s+/g, ' ').trim();
}

function PassageMenu({ lessonId, n, text }: { lessonId: number; n: number; text: string }) {
  const [done, setDone] = useState<string | null>(null);
  const url = () => `${window.location.origin}/lesson/${lessonId}?para=${n}`;
  const copy = async (s: string, label: string) => {
    try { await navigator.clipboard.writeText(s); setDone(label); } catch { setDone('Could not copy'); }
    setTimeout(() => setDone(null), 1800);
  };
  return (
    <details className="br-menu">
      <summary aria-label={`Options for passage ${n + 1}`}>⋯</summary>
      <div className="br-menu-pop" role="menu">
        <button type="button" role="menuitem" onClick={() => copy(text, 'Copied')}>Copy text</button>
        <button type="button" role="menuitem" onClick={() => copy(
          `Shaykh Ibrāhīm Niasse, Fī Riyāḍ al-Tafsīr, Lesson ${lessonId}, ¶${n + 1}, trans. Amadu Kunateh, ${url()}`, 'Citation copied')}>Cite</button>
        <button type="button" role="menuitem" onClick={async () => {
          const u = url();
          if (navigator.share) { try { await navigator.share({ url: u }); return; } catch { /* fall through */ } }
          copy(u, 'Link copied');
        }}>Share link</button>
        <a role="menuitem" href={`/get-involved?about=error&ref=${encodeURIComponent(`Lesson ${lessonId}, ¶${n + 1}`)}`}>Report an error</a>
        {done && <span className="br-menu-done" aria-live="polite">{done}</span>}
      </div>
    </details>
  );
}

// The compiler's footnotes stay out of the reading text (AK, 12 Dec 2026): his
// notes are under Sources and notes beside the lesson. Drop the linked markers
// and the bare "[1]" numbers alike.
const fnMark = (h: string) => h
  .replace(/<a\b[^>]*\bdata-fn="[^"]*"[^>]*>[\s\S]*?<\/a>/g, '')
  .replace(/\s?\[\d{1,2}\]/g, '');

export default function BookReader({ lessonId, blocks, translated, verseParas, prevId, nextId, draftNotice, readAlong, audioStarts }: Props) {
  const pages = useMemo(() => paginate(blocks, translated), [blocks, translated]);
  const pageOfBlock = useMemo(() => {
    const m = new Map<number, number>();
    pages.forEach((pg, p) => pg.forEach(bi => m.set(bi, p)));
    return m;
  }, [pages]);
  const blockOfPara = useMemo(() => {
    const m = new Map<number, number>();
    blocks.forEach((b, bi) => b.arIdx.forEach(a => m.set(a, bi)));
    return m;
  }, [blocks]);
  // Plain, diacritic-free text of each block, for "Search this lesson".
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
  const searchText = useMemo(() => blocks.map(b => norm([...b.en, ...b.ar].join(' ').replace(/<[^>]+>/g, ' '))), [blocks]); // eslint-disable-line react-hooks/exhaustive-deps
  const lastSearch = useRef<{ q: string; i: number }>({ q: '', i: -1 });

  const [page, setPage] = useState(0);
  const [whole, setWhole] = useState(false);
  // Reading view (AK, 12 Dec 2026): English, Arabic, or both.
  const [view, setViewState] = useState<'en' | 'ar' | 'both'>('en');
  const arOpen = view === 'both';
  const setView = (v: 'en' | 'ar' | 'both') => {
    setViewState(v);
    try { localStorage.setItem('reader-view', v); } catch { /* ignore */ }
  };
  const [target, setTarget] = useState<number | null>(null);
  const top = useRef<HTMLDivElement>(null);

  // Settings and deep links, on the client only (static pages have no query).
  useEffect(() => {
    try {
      setWhole(localStorage.getItem('reader-whole') === '1');
      const v = localStorage.getItem('reader-view');
      if (v === 'en' || v === 'ar' || v === 'both') setViewState(v);
      else if (localStorage.getItem('reader-ar-open') === '1') setViewState('both');
    } catch { /* storage unavailable */ }
    const q = new URLSearchParams(window.location.search);
    let para: number | null = null;
    const hash = /^#ar-para-(\d+)$/.exec(window.location.hash);
    if (q.get('para') !== null) para = Number(q.get('para'));
    // Links from verse pages, search and the home page address a passage as
    // #ar-para-N; the anchor only exists once its page is open, so open it.
    else if (hash) para = Number(hash[1]);
    else if (q.get('verse') && verseParas[q.get('verse') as string] !== undefined) para = verseParas[q.get('verse') as string];
    if (para !== null && blockOfPara.has(para)) {
      const bi = blockOfPara.get(para) as number;
      setPage(pageOfBlock.get(bi) as number);
      setTarget(bi);
    } else if (q.get('page')) {
      const p = Number(q.get('page')) - 1;
      if (p >= 0 && p < pages.length) setPage(p);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (target === null) return;
    const t = setTimeout(() => document.getElementById(`blk-${target}`)?.scrollIntoView({ block: 'center' }), 200);
    return () => clearTimeout(t);
  }, [target, page, whole]);

  const go = (p: number) => {
    if (p < 0 || p >= pages.length) return;
    setPage(p);
    setTarget(null);
    const u = new URL(window.location.href);
    u.searchParams.set('page', String(p + 1));
    u.searchParams.delete('para'); u.searchParams.delete('verse');
    window.history.replaceState(null, '', u.toString());
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // The recording on the bar above the lesson (LessonAudioBar) announces the
  // passage being heard: mark it, and turn the page when the reading moves on.
  const [hearing, setHearing] = useState<number | null>(null);
  const pageNow = useRef(0);
  useEffect(() => { pageNow.current = page; }, [page]);
  useEffect(() => {
    const on = (e: Event) => {
      const { n, jump } = (e as CustomEvent<{ n: number; jump?: boolean }>).detail;
      const bi = blockOfPara.get(n);
      if (bi === undefined) return;
      setHearing(bi);
      const p = pageOfBlock.get(bi) as number;
      if (jump || (!whole && pageNow.current !== p)) {
        if (!whole) setPage(p);
        setTarget(bi);
      }
    };
    window.addEventListener('lesson-audio-para', on);
    return () => window.removeEventListener('lesson-audio-para', on);
  }, [blockOfPara, pageOfBlock, whole]);

  // English alone: the sentence that answers the passage being heard is marked. The English is not
  // timed word by word, so the passage's time is shared among its sentences by their length.
  useEffect(() => {
    const HL = (typeof CSS !== 'undefined' && (CSS as unknown as { highlights?: Map<string, unknown> }).highlights) || null;
    const Hi = (window as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
        if (!HL || !Hi) return;
    if (view !== 'en' || hearing === null || !audioStarts) { HL.delete('br-heard'); return; }
    const startOf = (bi: number) => {
      const ts = blocks[bi].arIdx.map(a => audioStarts[String(a)]).filter((x): x is number => x !== undefined);
      return ts.length ? Math.min(...ts) : undefined;
    };
    const s0 = startOf(hearing);
    let s1: number | undefined;
    for (let j = hearing + 1; j < blocks.length && s1 === undefined; j++) s1 = startOf(j);
    if (s0 === undefined) { HL.delete('br-heard'); return; }
    let sents: [Range, number][] | null = null, lastK = -1;
    const build = () => {
      const art = document.getElementById(`blk-${hearing}`);
      if (!art) return null;
      const nodes: [Text, number][] = []; let txt = '';
      art.querySelectorAll('.br-en').forEach(el => {
        const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        for (let n = tw.nextNode() as Text | null; n; n = tw.nextNode() as Text | null) { nodes.push([n, txt.length]); txt += n.data; }
        txt += ' ';
      });
      if (!nodes.length) return null;
      const at = (i: number): [Text, number] => { let k = nodes.length - 1; while (k > 0 && nodes[k][1] > i) k--; const [n, o] = nodes[k]; return [n, Math.min(i - o, n.length)]; };
      const re = /[^.?!]*[.?!]+[”’⟩»)\]]*\s*|[^.?!]+$/g, out: [Range, number][] = [];
      let m: RegExpExecArray | null;
      // 'Q. 2:6' and 'b. Abī' are not sentence ends.
      const mk = txt.replace(/\b(Q|b|cf|i\.e|e\.g|vol|pp?|ch)\./g, w => w.slice(0, -1) + '\u2024');
      while ((m = re.exec(mk)) && m[0]) {
        const lead = m[0].length - m[0].trimStart().length, a = m.index + lead, z = m.index + m[0].trimEnd().length;
        if (z <= a) continue;
        const r = document.createRange(), A = at(a), Z = at(z);
        r.setStart(A[0], A[1]); r.setEnd(Z[0], Z[1]); out.push([r, z - a]);
      }
      const tot = out.reduce((x, y) => x + y[1], 0) || 1; let acc = 0;
      return out.map(([r, n]) => { const st = acc / tot; acc += n; return [r, st] as [Range, number]; });
    };
    const on = (e: Event) => {
      const t = (e as CustomEvent<number>).detail;
      if (typeof t !== 'number') return;
      sents ||= build();
      if (!sents || !sents.length) return;
      const span = (s1 ?? s0 + 60) - s0, f = Math.max(0, Math.min(0.999, (t - s0) / (span > 0 ? span : 60)));
      let k = 0; sents.forEach(([, st], i) => { if (st <= f) k = i; });
      if (k === lastK) return;
      lastK = k; HL.set('br-heard', new Hi(sents[k][0]));
      const q = sents[k][0].getBoundingClientRect();
      if (q.top < 80 || q.bottom > window.innerHeight * 0.8) window.scrollBy({ top: q.top - window.innerHeight * 0.4, behavior: 'smooth' });
    };
    window.addEventListener('lesson-audio-time', on);
    return () => { window.removeEventListener('lesson-audio-time', on); HL.delete('br-heard'); };
  }, [view, hearing, audioStarts, blocks, page]);

  // The player at the bottom (LessonPlayer) opens the page of the passage it is reading.
  useEffect(() => {
    const on = (e: Event) => {
      const bi = (e as CustomEvent<number>).detail;
      if (typeof bi !== 'number' || bi < 0 || bi >= blocks.length) return;
      if (!whole) setPage(pageOfBlock.get(bi) as number);
      setTarget(bi);
    };
    window.addEventListener('lesson-reader-goto', on);
    return () => window.removeEventListener('lesson-reader-goto', on);
  }, [blocks.length, pageOfBlock, whole]);

  // "Search this lesson", sent from the side panel. Each Enter goes to the next
  // passage that contains the words, on whatever page it is.
  useEffect(() => {
    const on = (e: Event) => {
      const q = norm(((e as CustomEvent<string>).detail || '').trim());
      if (!q) return;
      const hits = searchText.map((t, i) => (t.includes(q) ? i : -1)).filter(i => i >= 0);
      if (!hits.length) { window.dispatchEvent(new CustomEvent('reader-search-result', { detail: { i: 0, n: 0 } })); return; }
      const k = lastSearch.current.q === q ? (lastSearch.current.i + 1) % hits.length : 0;
      lastSearch.current = { q, i: k };
      const bi = hits[k];
      setPage(pageOfBlock.get(bi) as number);
      setTarget(bi);
      window.dispatchEvent(new CustomEvent('reader-search-result', { detail: { i: k + 1, n: hits.length } }));
    };
    window.addEventListener('reader-search', on);
    return () => window.removeEventListener('reader-search', on);
  }, [searchText, pageOfBlock]); // eslint-disable-line react-hooks/exhaustive-deps

  // Arrow keys and swipe turn the page.
  useEffect(() => {
    if (whole) return;
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') go(page + 1);
      if (e.key === 'ArrowLeft') go(page - 1);
    };
    let x0: number | null = null, y0 = 0;
    const ts = (e: TouchEvent) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
    const te = (e: TouchEvent) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 80 && Math.abs(dx) > 2 * Math.abs(dy)) go(page + (dx < 0 ? 1 : -1));
    };
    window.addEventListener('keydown', key);
    window.addEventListener('touchstart', ts, { passive: true });
    window.addEventListener('touchend', te, { passive: true });
    return () => { window.removeEventListener('keydown', key); window.removeEventListener('touchstart', ts); window.removeEventListener('touchend', te); };
  }); // re-bound each render so `page` is current

  // For read-aloud: turn the page from a speech callback, using refs so the
  // callback never sees a stale page number.
  const pageRef = useRef(0); pageRef.current = page;
  const wholeRef = useRef(false); wholeRef.current = whole;
  const goRef = useRef(go); goRef.current = go;
  const nextPageRef = useRef(() => {
    if (wholeRef.current || pageRef.current >= pagesLenRef.current - 1) return false;
    goRef.current(pageRef.current + 1);
    return true;
  });
  const pagesLenRef = useRef(0); pagesLenRef.current = pages.length;

  const toggleWhole = () => {
    const v = !whole; setWhole(v);
    try { localStorage.setItem('reader-whole', v ? '1' : '0'); } catch { /* ignore */ }
  };

  // Verse strip: each of the lesson's own āyāt, in order; tapping one opens the passage where
  // the Shaykh takes it up. He comments on several āyāt at once, so the lesson stays whole.
  const verseList = useMemo(() => Object.entries(verseParas)
    .map(([v, p]) => [v, p, ...v.split(':').map(Number)] as [string, number, number, number])
    .filter(([, p]) => blockOfPara.has(p))
    .sort((a, b) => a[2] - b[2] || a[3] - b[3]).map(([v, p]) => [v, p] as [string, number]), [verseParas]); // eslint-disable-line react-hooks/exhaustive-deps
  const vstrip = useRef<HTMLDivElement>(null);
  const toVerse = (v: string, p: number) => {
    const bi = blockOfPara.get(p) as number;
    if (!whole) setPage(pageOfBlock.get(bi) as number);
    setTarget(bi);
    const u = new URL(window.location.href);
    u.searchParams.set('verse', v); u.searchParams.delete('para'); u.searchParams.delete('page');
    window.history.replaceState(null, '', u.toString());
  };
  // The strip follows the passage being heard.
  const curVerse = useMemo(() => {
    if (hearing === null) return null;
    const top = Math.max(...blocks[hearing].arIdx);
    let cur: string | null = null;
    for (const [v, p] of verseList) if (p <= top) cur = v;
    return cur;
  }, [hearing, verseList, blocks]);
  useEffect(() => {
    const box = vstrip.current, b = box?.querySelector<HTMLElement>('.cur');
    if (box && b) box.scrollTo({ left: b.offsetLeft - box.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
  }, [curVerse]);

  const shown = whole ? blocks.map((_, i) => i) : (pages[page] || []);
  const last = whole || page === pages.length - 1;
  const progress = whole ? 100 : Math.round(((page + 1) / pages.length) * 100);
  const hasArabic = blocks.some(b => b.ar.length);

  return (
    <div className="book-reader" ref={top}>
      <div className="br-progress" aria-hidden="true"><div style={{ width: `${progress}%` }} /></div>

      <div className="br-bar" dir="ltr">
        {whole || pages.length < 2 ? <span>{whole ? 'Whole lesson' : 'Page 1 of 1'}</span> : (
          <span className="br-pill" role="group" aria-label={`Page ${page + 1} of ${pages.length}`}>
            <button type="button" onClick={() => go(page - 1)} disabled={page === 0} aria-label="Previous page">‹</button>
            <span>Page {page + 1} of {pages.length}</span>
            <button type="button" onClick={() => go(page + 1)} disabled={page === pages.length - 1} aria-label="Next page">›</button>
          </span>
        )}
        <span className="br-bar-actions">
          {!(AUDIO_MAP[LESSON_SURA[lessonId]] || translated) && <ReadAloud pageKey={`${page}-${whole}`} nextPage={nextPageRef.current} lang={translated ? 'en' : 'ar'} />}
          {translated && hasArabic && (
            <span className="br-view" role="group" aria-label="Read in">
              {([['en', 'English'], ['ar', 'Arabic'], ['both', 'Both']] as const).map(([k, label]) => (
                <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)}>{label}</button>
              ))}
            </span>
          )}
          {pages.length > 1 && (
            <button type="button" onClick={toggleWhole}>{whole ? 'Read page by page' : 'Show whole lesson'}</button>
          )}
        </span>
      </div>

      {verseList.length > 1 && (
        <div className="br-verses" ref={vstrip} role="group" aria-label={`Verses in this lesson · ${verseList.length}`} dir="ltr">
          {verseList.map(([v, p]) => (
            <button key={v} type="button" className={v === curVerse ? 'cur' : undefined} aria-current={v === curVerse || undefined}
              onClick={() => toVerse(v, p)}>{v}</button>
          ))}
        </div>
      )}

      {draftNotice && view !== 'ar' && <p className="br-draft" dir="ltr">Draft translation</p>}

      {shown.map(bi => {
        const b = blocks[bi];
        const n = b.arIdx[0] ?? bi;
        const enText = b.en.map(plain).join('\n\n');
        return (
          <article key={bi} id={`blk-${bi}`} className={`br-passage${target === bi ? ' br-target' : ''}`}
            style={hearing === bi ? { boxShadow: 'inset 3px 0 0 #8a6d1f' } : undefined}>
            <div className="br-side" dir="ltr">
              <span className="br-num">¶ {n + 1}{audioStarts?.[String(n)] !== undefined && (() => {
                const t = audioStarts[String(n)];
                return (
                  <button type="button" className="br-time" title="Play the recording from this passage"
                    aria-label={`Play from ${fmtTime(t)}`}
                    onClick={() => window.dispatchEvent(new CustomEvent('lesson-audio-seek', { detail: t }))}>
                    {' · '}{fmtTime(t)}
                  </button>
                );
              })()}</span>
              <PassageMenu lessonId={lessonId} n={n} text={enText || b.ar.map(plain).join('\n\n')} />
            </div>
            <div className="br-text">
              {b.arIdx.map(a => <span key={a} id={`ar-para-${a}`} className="br-anchor" />)}
              {translated && b.en.length > 0 && view !== 'ar' ? (
                <>
                  {b.en.map((h, i) => <div key={i} dir="ltr" className="br-en" dangerouslySetInnerHTML={{ __html: fnMark(h) }} />)}
                  {b.ar.length > 0 && (
                    <details className="br-ar-fold" open={arOpen || undefined} key={arOpen ? 'o' : 'c'}>
                      <summary dir="ltr">Arabic of this passage</summary>
                      {b.ar.map((h, i) => <div key={i} dir="rtl" lang="ar" translate="no" className="br-ar" data-para={b.arIdx[i]} dangerouslySetInnerHTML={{ __html: fnMark(h) }} />)}
                    </details>
                  )}
                </>
              ) : (
                b.ar.map((h, i) => <div key={i} dir="rtl" lang="ar" translate="no" className="br-ar br-ar-main" data-para={b.arIdx[i]} dangerouslySetInnerHTML={{ __html: fnMark(h) }} />)
              )}
            </div>
          </article>
        );
      })}

      {readAlong && <ReadAlong lessonId={lessonId} view={translated ? view : 'ar'} onListen={() => { /* English alone now follows the recording by sentence, so listening keeps the reader's view */ }} />}

      {(AUDIO_MAP[LESSON_SURA[lessonId]] || translated) && (
        <LessonPlayer lessonId={lessonId} blocks={blocks.map(b => ({ arIdx: b.arIdx, hasEn: b.en.length > 0 }))} starts={audioStarts} translated={translated} />
      )}

      <nav className="br-pager" aria-label="Pages" dir="ltr">
        {whole || page === 0 ? (
          prevId ? <Link href={`/lesson/${prevId}`} className="br-btn">← Lesson {prevId}</Link> : <span />
        ) : (
          <button type="button" className="br-btn" onClick={() => go(page - 1)}>← Previous page</button>
        )}
        {!whole && pages.length > 1 && <span className="br-hint">Arrow keys or swipe to turn</span>}
        {last ? (
          nextId ? <Link href={`/lesson/${nextId}`} className="br-btn br-btn-main">Lesson {nextId} →</Link> : <span />
        ) : (
          <button type="button" className="br-btn br-btn-main" onClick={() => go(page + 1)}>Next page →</button>
        )}
      </nav>
    </div>
  );
}
