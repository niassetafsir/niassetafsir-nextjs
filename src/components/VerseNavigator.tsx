'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { PickerSurah } from '@/components/VersePicker';

/**
 * The bar at the head of a verse page, after altafsir.com: the previous āya,
 * the sūra and the āya as two menus, the next āya. Choosing from either menu
 * opens that verse at once; there is no Go button to find.
 */
export default function VerseNavigator({ surahs, surah, ayah }: {
  surahs: PickerSurah[]; surah: number; ayah: number;
}) {
  const router = useRouter();
  const cur = surahs.find(s => s.id === surah);
  const max = cur?.ayahCount ?? 1;
  const prevSurah = surahs.find(s => s.id === surah - 1);
  const prev = ayah > 1 ? [surah, ayah - 1] : prevSurah ? [surah - 1, prevSurah.ayahCount] : null;
  const next = ayah < max ? [surah, ayah + 1] : surah < 114 ? [surah + 1, 1] : null;

  return (
    <nav className="verse-nav" aria-label="Choose a verse" dir="ltr">
      {prev ? (
        <Link href={`/verse/${prev[0]}/${prev[1]}`} className="verse-nav-step" aria-label={`Previous verse, ${prev[0]}:${prev[1]}`}>‹</Link>
      ) : <span className="verse-nav-step" aria-hidden />}
      <span className="folio-opento-text">
        <span className="oa-text">Open to</span>{' '}
        <select aria-label="Sūra" value={surah}
          onChange={e => router.push(`/verse/${e.target.value}/1`)}>
          {surahs.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <span className="oa-text">, verse</span>{' '}
        <select aria-label="Āya" value={ayah}
          onChange={e => router.push(`/verse/${surah}/${e.target.value}`)}>
          {Array.from({ length: max }, (_, i) => i + 1).map(n => <option key={n} value={n}>{n}</option>)}
        </select>
      </span>
      {next ? (
        <Link href={`/verse/${next[0]}/${next[1]}`} className="verse-nav-step" aria-label={`Next verse, ${next[0]}:${next[1]}`}>›</Link>
      ) : <span className="verse-nav-step" aria-hidden />}
    </nav>
  );
}
