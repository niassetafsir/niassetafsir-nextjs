'use client';
import { useState, useRef, useMemo, useEffect, type CSSProperties } from 'react';

// Sūrah number → audio URL. `url` is the noise-reduced copy (same length and timing
// as the cassette transfer); `original` is the untouched transfer.
export const AUDIO_MAP: Record<number, { url: string; sura: string; original?: string }> = {
  1:  { sura: 'Al-Fātiḥa',  url: 'https://utfs.io/f/0fMqDcCMURgcneTSRnL4miPvTrgLktfZwYp3I6sSlGuR75WC', original: 'https://utfs.io/f/THPX9CeGNWHPACdXBreV93UpyHCMSiXGWm2Re56A7EPDQaYq' },
  2:  { sura: 'Al-Baqara',  url: 'https://utfs.io/f/0fMqDcCMURgcTAUcXXmnWahE3zsJOt6ScZpmU5Q2Hv0e9LDA', original: 'https://utfs.io/f/THPX9CeGNWHP8XTnZi1DwNtXcWkpMe1QlGT5bv4SIjuLdP0J' },
  3:  { sura: 'Āl ʿImrān',  url: 'https://utfs.io/f/0fMqDcCMURgc5i8uYCmn6rOlbUt8MGTg0RqzXmHviS1ALZfW', original: 'https://utfs.io/f/THPX9CeGNWHPrXb9dfIQxpZ8KhVH5LnENzy2ObW1lfseMI0J' },
  4:  { sura: 'Al-Nisāʾ',   url: 'https://utfs.io/f/0fMqDcCMURgc0YJWNuCMURgcJVBwo5u8ZjsYmlIOe1GNXCDL', original: 'https://utfs.io/f/THPX9CeGNWHP9aJxlAfu0eHjkMoaC4hwRrJZEbPq257Im1Fi' },
  5:  { sura: 'Al-Māʾida',  url: 'https://utfs.io/f/0fMqDcCMURgcmv1YpLbpx3yfQo7ZWG8TwAIcYzMrhUKHRjei', original: 'https://utfs.io/f/THPX9CeGNWHPKDQy3a7PCISGTWrmXiwpyEQtRnuAPY5lcBdb' },
  6:  { sura: 'Al-Anʿām',   url: 'https://utfs.io/f/0fMqDcCMURgcg0rNTdZ5PTRp1LtM4mSX8DbVBKYxzIQWAHFl', original: 'https://utfs.io/f/THPX9CeGNWHPuOttgKN7bwk98PrHLdeUhZXnAvyqof0c63BC' },
  7:  { sura: 'Al-Aʿrāf',   url: 'https://utfs.io/f/0fMqDcCMURgc1pgnBCRJBjgcRLeTAuEyQlXa6FNqvS1fVm3p', original: 'https://utfs.io/f/THPX9CeGNWHPqHd0JyDeBWwAQPZRqHtG2SaJ0XOckK8gbf39' },
  8:  { sura: 'Al-Anfāl',   url: 'https://utfs.io/f/0fMqDcCMURgc1QxXFJBjgcRLeTAuEyQlXa6FNqvS1fVm3psb', original: 'https://utfs.io/f/THPX9CeGNWHPiOmi9d5ahkVHD4egKRxSC1rQdyFuwfXiYAjN' },
  9:  { sura: 'Al-Tawba',   url: 'https://utfs.io/f/0fMqDcCMURgc1knEZPJBjgcRLeTAuEyQlXa6FNqvS1fVm3ps', original: 'https://utfs.io/f/THPX9CeGNWHPkcCunnvbF3V6zmOWPjqeixGRvKXYpcLS5gf9' },
  10: { sura: 'Yūnus',      url: 'https://utfs.io/f/0fMqDcCMURgc1iO8B8JBjgcRLeTAuEyQlXa6FNqvS1fVm3ps', original: 'https://utfs.io/f/THPX9CeGNWHPGnKtoYm36D9dWMzsUBoFtCqSnOp1RTAYbfV0' },
  11: { sura: 'Hūd',        url: 'https://utfs.io/f/0fMqDcCMURgcIlKBwGznbC2Zwg4eh5Bcm3DtNPr7J09IXyRE', original: 'https://utfs.io/f/THPX9CeGNWHPtbbWoLQZad9F6SCrcz8BnOWVZ4DiU5IMNsvj' },
  12: { sura: 'Yūsuf',      url: 'https://utfs.io/f/0fMqDcCMURgc9nD4Esx0HZAigBlp6tMyqcKnbLPveom4OwsS', original: 'https://utfs.io/f/THPX9CeGNWHPcBeuRHLhTriY8VXNf1OJD2LvmKC0qxHsQ96j' },
  13: { sura: 'Al-Raʿd',    url: 'https://utfs.io/f/0fMqDcCMURgcIdnXY9mznbC2Zwg4eh5Bcm3DtNPr7J09IXyR', original: 'https://utfs.io/f/THPX9CeGNWHPAe4nKbV93UpyHCMSiXGWm2Re56A7EPDQaYql' },
  14: { sura: 'Ibrāhīm',    url: 'https://utfs.io/f/THPX9CeGNWHPMLjQtT3vMIg7Ta2DO0P8jlkWoxJs4RVQzfeb' },
  15: { sura: 'Al-Ḥijr',    url: 'https://utfs.io/f/0fMqDcCMURgcjAKo3tpwQdXRCK1ncahLYVlPmOyIbF5g6M4v', original: 'https://utfs.io/f/THPX9CeGNWHPlbVYS9X65sEDXxTQyridmz7KS8p1ONkUVYRv' },
  16: { sura: 'Al-Naḥl',    url: 'https://utfs.io/f/0fMqDcCMURgca18O2RXsg5cEwzfqZnGCtdK8IDHQSUyB9LxR', original: 'https://utfs.io/f/THPX9CeGNWHPZDZ66oJu6BrCvZKh4UxkqDIlo8nJbfiR2Qaz' },
  17: { sura: 'Al-Isrāʾ',   url: 'https://utfs.io/f/0fMqDcCMURgcWHmXuij4NMVvZ6wCqy2QbircseO8gd0aGEun', original: 'https://utfs.io/f/THPX9CeGNWHPqaQUlzDeBWwAQPZRqHtG2SaJ0XOckK8gbf39' },
  18: { sura: 'Al-Kahf',    url: 'https://utfs.io/f/THPX9CeGNWHPaU0ngjllkbgIHAdeWKjZNOi1rscqXhGwx6BE' },
};

// Lesson → primary sūrah number
export const LESSON_SURA: Record<number, number> = {
  1:1, 2:2, 3:2, 4:2, 5:2, 6:2, 7:2, 8:3, 9:3, 10:3,
  11:4, 12:4, 13:4, 14:5, 15:5, 16:6, 17:6, 18:7, 19:7,
  20:7, 21:8, 22:9, 23:9, 24:10, 25:11, 26:11, 27:12,
  28:13, 29:15, 30:16,
  31:18, 32:19, 33:20, 34:21, 35:23, 36:24, 37:26, 38:27, 39:29, 40:31, 41:33, 42:35, 43:37, 44:40, 45:41, 46:44, 47:48, 48:51, 49:55, 50:58, 51:62, 52:67, 53:72, 54:78, 55:87, 56:112,
};

interface LessonAudioBarProps {
  lessonId: number;
  /** Seconds into the recording where each paragraph (by paraIndex) begins. */
  starts?: Record<string, number>;
}

const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// The recording, always on the bar above the lesson. Where a lesson has
// paragraph timings (src/data/audioTimings.json) the bar also tells the reader
// which passage is being heard, turns the page with it, and can start from the
// passage on screen. BookReader listens for 'lesson-audio-para'.
export default function LessonAudioBar({ lessonId, starts }: LessonAudioBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [heard, setHeard] = useState<number | null>(null);
  const lastPara = useRef<number | null>(null);
  const raf = useRef(0);
  // The read-along (reader/ReadAlong.tsx) asks to play from a word, or to pause.
  useEffect(() => {
    const onSeek = (e: Event) => { const el = audioRef.current; if (!el) return; el.currentTime = (e as CustomEvent<number>).detail; el.play().catch(() => {}); };
    const onPause = () => audioRef.current?.pause();
    window.addEventListener('lesson-audio-seek', onSeek);
    window.addEventListener('lesson-audio-pause', onPause);
    return () => { window.removeEventListener('lesson-audio-seek', onSeek); window.removeEventListener('lesson-audio-pause', onPause); cancelAnimationFrame(raf.current); };
  }, []);

  const timeline = useMemo(() => Object.entries(starts || {})
    .map(([n, t]) => [Number(n), t] as [number, number]).sort((a, b) => a[1] - b[1]), [starts]);

  const suraNum = LESSON_SURA[lessonId];
  const audio = suraNum ? AUDIO_MAP[suraNum] : null;
  if (!audio) {
    // No recording for this lesson: no row. A bar that only says so is
    // a line of chrome above the text with nothing to press.
    return null;
  }

  const announce = (n: number, jump = false) =>
    window.dispatchEvent(new CustomEvent('lesson-audio-para', { detail: { n, jump } }));

  const onTime = () => {
    const el = audioRef.current; if (!el) return;
    const now = el.currentTime;
    setCur(c => (Math.floor(c) === Math.floor(now) ? c : now));
    window.dispatchEvent(new CustomEvent('lesson-audio-time', { detail: now }));
    if (!timeline.length) return;
    let n: number | null = null;
    for (const [p, t] of timeline) { if (t <= el.currentTime) n = p; else break; }
    if (n !== null && n !== lastPara.current) { lastPara.current = n; setHeard(n); announce(n); }
  };

  const toggle = () => {
    const el = audioRef.current; if (!el) return;
    if (el.paused) el.play().catch(() => {}); else el.pause();
  };

  // Start at the passage at the top of the screen, or the nearest timed one before it.
  const fromHere = () => {
    const el = audioRef.current; if (!el || !timeline.length) return;
    let n: number | null = null;
    for (const a of Array.from(document.querySelectorAll<HTMLElement>('[id^="ar-para-"]'))) {
      const box = (a.closest('article') || a).getBoundingClientRect();
      if (box.bottom > 90) { n = Number(a.id.slice(8)); break; }
    }
    let t = timeline[0][1];
    if (n !== null) for (const [p, s] of [...timeline].sort((x, y) => x[0] - y[0])) { if (p <= n) t = s; else break; }
    el.currentTime = t;
    lastPara.current = null;
    el.play().catch(() => {});
  };

  const btn: CSSProperties = { color: '#8a6d1f', background: 'none', border: 0, padding: '8px 6px', cursor: 'pointer', whiteSpace: 'nowrap' };

  return (
    <div dir="ltr" className="flex items-center gap-1 px-2 font-english text-xs"
      style={{ borderBottom: '1px solid rgba(13,31,10,0.1)', minWidth: 0 }}>
      <button type="button" onClick={toggle} style={{ ...btn, fontSize: 14 }}
        aria-label={playing ? 'Pause the recording' : 'Play the recording'}
        title={`Shaykh Ibrāhīm Niasse · Arabic tafsīr · Sūrat ${audio.sura}`}>
        {playing ? '❚❚' : '▶'}
      </button>
      <span style={{ color: 'rgba(13,31,10,0.6)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {fmt(cur)}{dur ? ` / ${fmt(dur)}` : ''}
      </span>
      <input type="range" min={0} max={dur || 1} step={1} value={Math.min(cur, dur || 1)}
        onChange={e => { const el = audioRef.current; if (el) { el.currentTime = Number(e.target.value); setCur(el.currentTime); } }}
        aria-label="Position in the recording" style={{ flex: 1, minWidth: 40, accentColor: '#8a6d1f' }} />
      {timeline.length > 0 && (
        <button type="button" onClick={fromHere} style={btn} title="Play from the passage on screen">From here</button>
      )}
      {heard !== null && (
        <button type="button" onClick={() => announce(heard, true)} style={btn} title="Go to the passage being read">¶ {heard + 1}</button>
      )}
      <audio ref={audioRef} src={audio.url} preload="none"
        onTimeUpdate={onTime} onLoadedMetadata={e => setDur(e.currentTarget.duration || 0)}
        onPlay={() => { setPlaying(true); cancelAnimationFrame(raf.current); const loop = () => { onTime(); raf.current = requestAnimationFrame(loop); }; loop(); }}
        onPause={() => { setPlaying(false); cancelAnimationFrame(raf.current); }} onEnded={() => { setPlaying(false); cancelAnimationFrame(raf.current); }} />
    </div>
  );
}
