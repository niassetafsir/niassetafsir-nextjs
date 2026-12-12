'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AUDIO_MAP, LESSON_SURA } from '../LessonAudioBar';
import { textNodes, prepare, sentences, rangeFor, mark, pickVoice, type Item } from './ReadAloud';

/*
 * One player for the lesson, fixed at the bottom of the screen:
 *   Arabic only — Shaykh Ibrāhīm's recording; the read-along (ReadAlong.tsx)
 *                 follows it word by word.
 *   English     — the translation read aloud by the reader's browser voice.
 *   Both        — passage by passage: the Shaykh's Arabic for the passage,
 *                 then its English, then the next passage. Needs paragraph
 *                 timings (src/data/audioTimings.json).
 * Events: sends 'lesson-audio-time' and 'lesson-audio-para' (read-along,
 * page turning); listens for 'lesson-audio-seek' (¶ times, word card) and
 * 'lesson-audio-pause' (word card); sends 'lesson-reader-goto' to open a
 * passage's page.
 */

type Mode = 'ar' | 'en' | 'both';
type Block = { arIdx: number[]; hasEn: boolean };
type Props = { lessonId: number; blocks: Block[]; starts?: Record<string, number>; translated: boolean };

const RATES = [0.8, 1, 1.2, 1.5];
const RATE_KEY = 'reader-listen-rate';
const MODE_KEY = 'reader-listen-mode';
const LABEL: Record<Mode, string> = { ar: 'Arabic recording', en: 'English voice', both: 'Recording, then English' };
export const fmt = (t: number) => {
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = String(Math.floor(t % 60)).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
};
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

export default function LessonPlayer({ lessonId, blocks, starts, translated }: Props) {
  const audioUrl = AUDIO_MAP[LESSON_SURA[lessonId]]?.url;
  const [speech, setSpeech] = useState(false);
  const [mode, setMode] = useState<Mode>('ar');
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [heard, setHeard] = useState<number | null>(null);
  const [rate, setRate] = useState(1);
  const [open, setOpen] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const raf = useRef(0);
  const run = useRef(0);            // bumps on every stop: stale callbacks do nothing
  const modeRef = useRef<Mode>('ar');
  const rateRef = useRef(1);
  const lastPara = useRef<number | null>(null);
  const seg = useRef<{ bi: number; end: number } | null>(null); // Both: the Arabic stretch now playing
  const step = useRef<{ bi: number; phase: 'ar' | 'en' } | null>(null);

  const timeline = useMemo(() => Object.entries(starts || {}).map(([n, t]) => [Number(n), t] as [number, number]).sort((a, b) => a[1] - b[1]), [starts]);
  const blockStart = (bi: number): number | null => {
    const ts = (blocks[bi]?.arIdx || []).map(a => starts?.[String(a)]).filter((t): t is number => t !== undefined);
    return ts.length ? Math.min(...ts) : null;
  };
  const nextStart = (bi: number) => {
    for (let j = bi + 1; j < blocks.length; j++) { const s = blockStart(j); if (s !== null) return s; }
    return Infinity;
  };

  const canAr = !!audioUrl;
  const canEn = translated && speech;
  const canBoth = canAr && canEn && timeline.length > 0;
  const modes = (['ar', 'en', 'both'] as Mode[]).filter(m => (m === 'ar' ? canAr : m === 'en' ? canEn : canBoth));

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const check = () => setSpeech(!!pickVoice('en'));
    check();
    window.speechSynthesis.addEventListener('voiceschanged', check);
    try { const r = Number(localStorage.getItem(RATE_KEY)); if (RATES.includes(r)) { setRate(r); rateRef.current = r; } } catch { /* ignore */ }
    return () => { window.speechSynthesis.removeEventListener('voiceschanged', check); window.speechSynthesis.cancel(); };
  }, []);

  // Choose the starting mode once the options are known.
  useEffect(() => {
    if (!modes.length) return;
    let m: Mode = modes[0];
    try { const s = localStorage.getItem(MODE_KEY) as Mode | null; if (s && modes.includes(s)) m = s; } catch { /* ignore */ }
    if (!modes.includes(modeRef.current) || modeRef.current !== m) { modeRef.current = m; setMode(m); }
  }, [canAr, canEn, canBoth]); // eslint-disable-line react-hooks/exhaustive-deps

  const goto = (bi: number) => window.dispatchEvent(new CustomEvent('lesson-reader-goto', { detail: bi }));

  // ---- English voice, one passage at a time ----
  const unmark = () => { document.querySelectorAll('.br-speaking').forEach(n => n.classList.remove('br-speaking')); mark('br-word', null); mark('br-sent', null); };
  const speakBlock = async (bi: number, token: number): Promise<boolean> => {
    goto(bi);
    await wait(400);
    if (token !== run.current) return false;
    const items: Item[] = Array.from(document.querySelectorAll<HTMLElement>(`#blk-${bi} .br-en`))
      .map(el => { const { nodes, raw } = textNodes(el); return { el, nodes, parts: sentences(prepare(raw, 'en')) }; })
      .filter(q => q.parts.length);
    for (const item of items) {
      unmark(); item.el.classList.add('br-speaking');
      item.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      for (const part of item.parts) {
        if (token !== run.current) return false;
        const span = (i: number, j: number) => rangeFor(item, part.map[Math.max(0, Math.min(part.map.length - 1, i))].a, part.map[Math.max(0, Math.min(part.map.length - 1, j - 1))].b);
        mark('br-word', null); mark('br-sent', span(0, part.map.length));
        await new Promise<void>(done => {
          const u = new SpeechSynthesisUtterance(part.text);
          const v = pickVoice('en'); if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
          u.rate = rateRef.current;
          u.onboundary = ev => {
            if (token !== run.current || ev.name !== 'word') return;
            const i = ev.charIndex; let j = ev.charLength ? i + ev.charLength : i;
            if (!ev.charLength) while (j < part.text.length && !/[\s,.;:?!—]/.test(part.text[j])) j++;
            if (j > i) mark('br-word', span(i, j));
          };
          u.onend = () => done(); u.onerror = () => done();
          window.speechSynthesis.speak(u);
        });
      }
    }
    unmark();
    return token === run.current;
  };

  // ---- Sequences ----
  const englishFrom = async (bi: number, token: number) => {
    for (let b = bi; b < blocks.length; b++) {
      if (!blocks[b].hasEn) continue;
      step.current = { bi: b, phase: 'en' };
      if (!(await speakBlock(b, token))) return;
    }
    if (token === run.current) { setPlaying(false); step.current = null; }
  };
  const bothFrom = async (bi: number, token: number) => {
    if (bi >= blocks.length) { setPlaying(false); step.current = null; return; }
    const s = blockStart(bi);
    if (s === null) {
      step.current = { bi, phase: 'en' };
      if (blocks[bi].hasEn && !(await speakBlock(bi, token))) return;
      if (token === run.current) bothFrom(bi + 1, token);
      return;
    }
    step.current = { bi, phase: 'ar' };
    seg.current = { bi, end: nextStart(bi) };
    goto(bi);
    const el = audio.current; if (!el) return;
    el.currentTime = s;
    el.play().catch(() => {});
  };
  // Called from the clock when the Arabic stretch of a passage has been heard.
  const arabicDone = async (bi: number, token: number) => {
    audio.current?.pause();
    seg.current = null;
    step.current = { bi, phase: 'en' };
    if (blocks[bi]?.hasEn && !(await speakBlock(bi, token))) return;
    if (token === run.current) bothFrom(bi + 1, token);
  };

  // ---- Clock ----
  const tick = () => {
    const el = audio.current; if (!el) return;
    const now = el.currentTime;
    setCur(c => (Math.floor(c) === Math.floor(now) ? c : now));
    window.dispatchEvent(new CustomEvent('lesson-audio-time', { detail: now }));
    let n: number | null = null;
    for (const [p, t] of timeline) { if (t <= now) n = p; else break; }
    if (n !== null && n !== lastPara.current) {
      lastPara.current = n; setHeard(n);
      window.dispatchEvent(new CustomEvent('lesson-audio-para', { detail: { n, jump: false } }));
    }
    if (modeRef.current === 'both' && seg.current && now >= seg.current.end) {
      const bi = seg.current.bi; seg.current = null;
      arabicDone(bi, run.current);
    }
  };
  const loop = () => { tick(); raf.current = requestAnimationFrame(loop); };

  const blockOnScreen = (): number => {
    for (const a of Array.from(document.querySelectorAll<HTMLElement>('article[id^="blk-"]'))) {
      if (a.getBoundingClientRect().bottom > 90) return Number(a.id.slice(4));
    }
    return 0;
  };
  const blockOfTime = (t: number): number => {
    let best = 0;
    blocks.forEach((_, bi) => { const s = blockStart(bi); if (s !== null && s <= t + 0.5) best = bi; });
    return best;
  };

  const stopAll = () => {
    run.current++;
    window.speechSynthesis?.cancel();
    audio.current?.pause();
    seg.current = null;
    unmark();
  };

  const start = (bi: number) => {
    stopAll();
    const token = run.current;
    setPlaying(true);
    const m = modeRef.current;
    if (m === 'ar') {
      const s = blockStart(bi);
      const el = audio.current; if (!el) return;
      if (s !== null) el.currentTime = s;
      lastPara.current = null;
      el.play().catch(() => {});
    } else if (m === 'en') englishFrom(bi, token);
    else bothFrom(bi, token);
  };

  const play = () => {
    const m = modeRef.current;
    if (m === 'ar') {
      // A recording shared by several lessons: the first press starts at this
      // lesson's passage on screen, not at the top of the file.
      const el = audio.current;
      const first = timeline.length ? timeline[0][1] : 0;
      if (el && el.currentTime < first - 1) {
        let bi = blockOnScreen();
        while (bi < blocks.length && blockStart(bi) === null) bi++;
        if (bi >= blocks.length) { el.currentTime = first; setPlaying(true); el.play().catch(() => {}); return; }
        start(bi); return;
      }
      setPlaying(true); el?.play().catch(() => {}); return;
    }
    // English and Both resume at the passage they stopped in (or the one on screen).
    const st = step.current;
    if (!st) { start(blockOnScreen()); return; }
    stopAll(); const token = run.current; setPlaying(true);
    if (m === 'en') englishFrom(st.bi, token);
    else if (st.phase === 'en') { arabicDone(st.bi, token); }
    else bothFrom(st.bi, token);
  };
  const pause = () => { stopAll(); setPlaying(false); };

  const changeMode = (m: Mode) => {
    pause(); step.current = null; modeRef.current = m; setMode(m);
    try { localStorage.setItem(MODE_KEY, m); } catch { /* ignore */ }
  };
  const changeRate = (r: number) => {
    setRate(r); rateRef.current = r;
    try { localStorage.setItem(RATE_KEY, String(r)); } catch { /* ignore */ }
  };

  // ¶ times and the word card ask to play from a moment in the recording.
  useEffect(() => {
    const onSeek = (e: Event) => {
      const t = (e as CustomEvent<number>).detail;
      if (modeRef.current === 'en') { modeRef.current = 'ar'; setMode('ar'); }
      if (modeRef.current === 'both') {
        stopAll(); const token = run.current; setPlaying(true);
        const bi = blockOfTime(t);
        step.current = { bi, phase: 'ar' }; seg.current = { bi, end: nextStart(bi) };
        const el = audio.current; if (!el) return;
        el.currentTime = t; el.play().catch(() => {});
        void token;
        return;
      }
      stopAll(); setPlaying(true);
      const el = audio.current; if (!el) return;
      el.currentTime = t; lastPara.current = null; el.play().catch(() => {});
    };
    const onPause = () => pause();
    window.addEventListener('lesson-audio-seek', onSeek);
    window.addEventListener('lesson-audio-pause', onPause);
    return () => { window.removeEventListener('lesson-audio-seek', onSeek); window.removeEventListener('lesson-audio-pause', onPause); };
  }); // re-bound each render so the handlers see current props
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  useEffect(() => { try { setOpen(localStorage.getItem('reader-player-open') === '1'); } catch { /* ignore */ } }, []);
  const toggleOpen = (v: boolean) => { setOpen(v); try { localStorage.setItem('reader-player-open', v ? '1' : '0'); } catch { /* ignore */ } };

  if (!modes.length) return null;
  const showClock = mode !== 'en' && canAr;

  return (
    <>
      <div className={open ? 'lp-spacer' : 'lp-spacer lp-spacer-min'} aria-hidden="true" />
      {!open && (
        <div className="lp-pill" dir="ltr" role="region" aria-label="Listen to the lesson">
          <button type="button" className="lp-play" onClick={playing ? pause : play} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
          <button type="button" className="lp-pill-label" onClick={() => toggleOpen(true)} aria-label="Open the player">
            Listen · {mode === 'ar' ? 'Arabic' : mode === 'en' ? 'English' : 'Both'}{heard !== null && mode !== 'en' ? ` · ¶ ${heard + 1}` : ''} <span aria-hidden="true">⌃</span>
          </button>
        </div>
      )}
      <div className="lp-bar" dir="ltr" role="region" aria-label="Listen to the lesson" hidden={!open}>
        <button type="button" className="lp-close" onClick={() => toggleOpen(false)} aria-label="Fold the player">⌄</button>
        <div className="lp-modes" role="radiogroup" aria-label="What to hear">
          <span className="lp-modes-label">Listen to</span>
          {modes.map(m => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} onClick={() => changeMode(m)}>{LABEL[m]}</button>
          ))}
        </div>
        <div className="lp-row">
          <button type="button" className="lp-play" onClick={playing ? pause : play} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
          {showClock ? (
            <>
              <span className="lp-time">{fmt(cur)}{dur ? ` / ${fmt(dur)}` : ''}</span>
              <input type="range" min={0} max={dur || 1} step={1} value={Math.min(cur, dur || 1)} aria-label="Position in the recording"
                onChange={e => {
                  const el = audio.current; if (!el) return;
                  const t = Number(e.target.value); el.currentTime = t; setCur(t);
                  if (modeRef.current === 'both' && seg.current) { const bi = blockOfTime(t); seg.current = { bi, end: nextStart(bi) }; step.current = { bi, phase: 'ar' }; }
                }} />
            </>
          ) : <span className="lp-grow" />}
          {mode !== 'ar' && (
            <select value={rate} onChange={e => changeRate(Number(e.target.value))} aria-label="English reading speed">
              {RATES.map(r => <option key={r} value={r}>{r}×</option>)}
            </select>
          )}
          {(mode === 'en' || timeline.length > 0) && (
            <button type="button" onClick={() => start(blockOnScreen())} title="Play from the passage on screen">From here</button>
          )}
          {heard !== null && mode !== 'en' && (
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('lesson-audio-para', { detail: { n: heard, jump: true } }))} title="Go to the passage being heard">¶ {heard + 1}</button>
          )}
        </div>
        {audioUrl && (
          <audio ref={audio} src={audioUrl} preload="none"
            onLoadedMetadata={e => setDur(e.currentTarget.duration || 0)}
            onPlay={() => { cancelAnimationFrame(raf.current); loop(); }}
            onPause={() => { cancelAnimationFrame(raf.current); tick(); }}
            onEnded={() => {
              cancelAnimationFrame(raf.current);
              if (modeRef.current === 'both' && step.current?.phase === 'ar') arabicDone(step.current.bi, run.current);
              else setPlaying(false);
            }} />
        )}
      </div>
    </>
  );
}
