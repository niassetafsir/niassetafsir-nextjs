// How this site cites its own text of Fī Riyāḍ al-Tafsīr.
//
// The text here is Amadu Kunateh's edition, made from the Tunis printings of
// 2010 and 2022 and being collated with the 1964 recordings (AK, 25 Dec 2026).
// A citation therefore names this edition. The 2022 printing is named only as
// what the volume and page numbers refer to.
const COMPILER = 'Muḥammad b. al-Shaykh ʿAbd Allāh al-Tijānī';
export const SITE_DOI = '10.5281/zenodo.22983107';

export const EDITION_CITATION =
  `Ibrāhīm Niasse, Fī Riyāḍ al-Tafsīr li-l-Qurʾān al-Karīm, comp. ${COMPILER}, ` +
  `ed. and trans. Amadu Kunateh, Manṭiq al-Fayḍa (niassetafsir.org, 2025–), doi:${SITE_DOI}`;

/** `print` is a volume and page in the 2022 printing, e.g. "vol. 3, p. 84". */
export function citePassage(o: { lessonId?: number; title?: string; verseRange?: string; print?: string; accessed?: string }): string {
  const where = [
    o.lessonId ? `Lesson ${o.lessonId}` : '',
    o.title || '',
    o.verseRange && !o.title?.includes(o.verseRange) ? o.verseRange : '',
  ].filter(Boolean).join(', ');
  return EDITION_CITATION
    + (where ? `, ${where}` : '')
    + (o.print ? ` [2022 printing, ${o.print}]` : '')
    + '.'
    + (o.lessonId ? ` niassetafsir.org/lesson/${o.lessonId}.` : '')
    + (o.accessed ? ` Accessed ${o.accessed}.` : '');
}
