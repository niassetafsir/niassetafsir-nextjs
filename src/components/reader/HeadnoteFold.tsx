'use client';
import { useEffect, useRef, useState } from 'react';

/**
 * The translator's headnote, folded once read. Open on a reader's first visit
 * to a lesson, closed on later visits; either way one tap opens or closes it,
 * and the choice is remembered per lesson.
 */
export default function HeadnoteFold({ lessonId, topics, body, author }: {
  lessonId: number; topics: string[]; body: string[]; author: string;
}) {
  const key = `headnote-open-${lessonId}`;
  const [open, setOpen] = useState(true);
  const ref = useRef<HTMLDetailsElement>(null);
  // The Headnote button in the side panel opens or closes this fold.
  useEffect(() => { window.dispatchEvent(new CustomEvent('headnote-state', { detail: open })); }, [open]);
  useEffect(() => {
    const on = () => {
      const d = ref.current; if (!d) return;
      d.open = !d.open;
      if (d.open) d.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('headnote-toggle', on);
    return () => window.removeEventListener('headnote-toggle', on);
  }, []);
  useEffect(() => {
    try {
      const v = localStorage.getItem(key);
      if (v === null) { localStorage.setItem(key, '0'); if (window.innerWidth < 1024) setOpen(false); } // seen once: fold next time; folded at first on a phone
      else setOpen(v === '1');
    } catch { /* storage unavailable */ }
  }, [key]);
  return (
    <details ref={ref} className="bp-headnote" open={open} onToggle={e => {
      const v = (e.currentTarget as HTMLDetailsElement).open;
      setOpen(v);
      try { localStorage.setItem(key, v ? '1' : '0'); } catch { /* ignore */ }
    }}>
      <summary>HEADNOTE <i>· by the translator</i></summary>
      <p className="bp-topics"><b>KEY TOPICS</b>{topics.join(' · ')}</p>
      {body.map((p, i) => <p key={i}>{p}</p>)}
      <p className="bp-sig">{author}</p>
    </details>
  );
}
