import lessonRanges from '@/data/lessonRanges.json';

type R = { start: [number, number]; end: [number, number] };
const RANGES = Object.entries(lessonRanges as unknown as Record<string, R>).map(([k, r]) => [Number(k), r] as const);

/** The lesson whose span holds this āya, and a link that opens it there. */
export function lessonLinkForVerse(surah: number, ayah: number): string {
  const hit = RANGES.find(([, r]) =>
    (surah > r.start[0] || (surah === r.start[0] && ayah >= r.start[1])) &&
    (surah < r.end[0] || (surah === r.end[0] && ayah <= r.end[1])));
  return hit ? `/lesson/${hit[0]}?verse=${surah}:${ayah}` : `/surah/${surah}`;
}
