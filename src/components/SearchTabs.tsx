'use client';
import { useEffect, useState } from 'react';

/**
 * The kinds of result as tabs (after usul.ai): All, or one kind at a time.
 * Each tab shows only the section whose heading carries its id; All shows
 * every section. The sections are server-rendered; this only hides the rest.
 */
export default function SearchTabs({ tabs, initial = 'all' }: { tabs: { id: string; label: string; n: number }[]; initial?: string }) {
  const [on, setOn] = useState(tabs.some(t => t.id === initial) ? initial : 'all');
  useEffect(() => {
    for (const t of tabs) {
      const head = document.getElementById(t.id);
      const sec = head?.closest('section') ?? head?.parentElement;
      if (sec) (sec as HTMLElement).style.display = on === 'all' || on === t.id ? '' : 'none';
    }
  }, [on, tabs]);
  return (
    <div className="search-tabs" role="tablist" aria-label="Results">
      {[{ id: 'all', label: 'All', n: tabs.reduce((a, t) => a + t.n, 0) }, ...tabs].map(t => (
        <button key={t.id} type="button" role="tab" aria-selected={on === t.id} onClick={() => setOn(t.id)}>
          {t.label} <span className="search-tab-n">{t.n}</span>
        </button>
      ))}
    </div>
  );
}
