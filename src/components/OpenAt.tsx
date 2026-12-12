'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { PickerSurah } from '@/components/VersePicker';

/**
 * "Open the book at [sūra], verse [āya]" -- the verse picker as one line of
 * prose. Choosing the āya opens it; "Open" does the same for the āya shown.
 */
export default function OpenAt({ surahs, lead = 'Open the book at' }: { surahs: PickerSurah[]; lead?: string }) {
  const router = useRouter();
  const [surah, setSurah] = useState(1);
  const [ayah, setAyah] = useState(1);
  const max = surahs.find(s => s.id === surah)?.ayahCount ?? 1;
  const go = (s = surah, a = ayah) => router.push(`/verse/${s}/${a}`);
  return (
    <form className="open-at" dir="ltr" onSubmit={e => { e.preventDefault(); go(); }}>
      <span className="oa-lead">{lead}</span>{' '}
      <label className="oa-field oa-sura">
        <span className="oa-cap">Sūra</span>
        <select aria-label="Sūra" value={surah} onChange={e => { setSurah(Number(e.target.value)); setAyah(1); }}>
          {surahs.map(s => <option key={s.id} value={s.id}>{s.id}. {s.name}</option>)}
        </select>
      </label>
      <span className="oa-text">, verse</span>{' '}
      <label className="oa-field oa-ayah">
        <span className="oa-cap">Verse</span>
        <select aria-label="Āya" value={ayah} onChange={e => { const a = Number(e.target.value); setAyah(a); go(surah, a); }}>
          {Array.from({ length: max }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      {' '}<button type="submit">Open →</button>
    </form>
  );
}
