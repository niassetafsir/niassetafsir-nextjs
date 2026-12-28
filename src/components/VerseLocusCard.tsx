import Link from 'next/link';
import type { ReactNode } from 'react';
import { type VerseEntry } from '@/lib/corpus';

// One passage on a verse page, kept plain for a student or researcher: his
// Arabic, an English rendering or summary, and a short citation. The working
// apparatus (reader flags, derivation, stance, witness editors, confidence)
// stays in the data and the Word dossiers, not on the page.

export interface LocusExcerpt {
  /** His whole passage, paragraph by paragraph, each with its own English. */
  pairs?: { ar: string; en: string | null }[];
  ar?: string | null;
  en?: string | null;
  href?: string;
  /** Where the containing lesson OPENS in the printed edition. */
  printedRef?: string | null;
}

/** A reader-sized title: "Fī Riyāḍ al-Tafsīr", "Kāshif al-ilbās". */
export function shortTitle(work: { id: string; titleTranslit?: string | null }): string {
  if (work.id === 'fi-riyad') return 'Fī Riyāḍ al-Tafsīr';
  const t = work.titleTranslit ?? work.id;
  const words = t.split(' ');
  const cut = words.findIndex((w, i) => i >= 2 && /^(ʿan|fī|li-l-|bi-l-|ilā|wa-l-|min|al-maʾkhūdha)$/.test(w));
  return (cut > 0 ? words.slice(0, cut).join(' ') : t).replace(/[:,]$/, '');
}

export default function VerseLocusCard({
  entry,
  excerpt,
  hideCitation = false,
}: {
  entry: VerseEntry;
  excerpt?: LocusExcerpt;
  /** Set on every passage of a run from the same lesson or page but the
   *  last, so the citation and the link are printed once for the run. */
  hideCitation?: boolean;
}) {
  const { link, locus, witness, work } = entry;
  const inSession = link.derivation === 'session-range';
  const lessonId = locus.address.lesson;
  // Into the lesson at this āya, never its first page.
  const lessonHref = lessonId !== undefined ? (excerpt?.href ?? `/lesson/${lessonId}?verse=${link.surah}:${link.ayahStart}`) : null;
  const pairs = excerpt?.pairs?.length ? excerpt.pairs
    : [{ ar: excerpt?.ar ?? locus.textAr ?? null, en: excerpt?.en ?? locus.textEn ?? null }];
  const hasBody = pairs.some(p => p.ar || p.en);
  // What kind of English the reader is given beside a passage from his other
  // works: a translation, or a summary of how he uses the verse. Fī Riyāḍ
  // English is always translation and needs no label.
  const enLabel = work.id === 'fi-riyad' || excerpt?.en ? null
    : locus.englishIsSummary ? 'Summary' : 'Translation';

  // A passage with no text and no lesson to point to has nothing to show.
  if (!hasBody && !lessonHref) return null;

  // Who is speaking, only when it is not plainly him.
  const speaker =
    entry.isNiasse
      ? locus.voice === 'reported'
        ? `Reported by ${work.relation === 'student' ? (work.author ?? 'a disciple') : 'a disciple'}`
        : locus.voice === 'uncertain'
          ? 'Attribution uncertain'
          : locus.voice === 'on-behalf'
            ? 'Written on his behalf'
            : null
      : locus.attributedTo ?? work.author ?? null;

  // Citation: title, date, place in the book.
  const where = lessonId !== undefined
    ? `Lesson ${lessonId}${excerpt?.printedRef ? `, ${excerpt.printedRef}` : ''}`
    : (locus.address.raw ?? '').replace(/\s*\(PDF[^)]*\)/g, '').replace(/\s*[—-]\s*page not yet resolved/i, '');
  const date = work.composed?.hijri
    ? [work.composed.hijri, work.composed.gregorian].filter(Boolean).join('/')
    : null;
  const titleHref = work.id === 'fi-riyad' ? (lessonHref ?? '/read') : (work.relation === 'student' ? `/students/${work.id}` : `/beyond/${work.id}`);

  return (
    <article className={`folio-note mb-3.5${work.id !== 'fi-riyad' ? ' folio-other-note' : ''}`} dir="ltr">
      {(locus.question || speaker) && (
        <div className="px-4 pt-3.5 pb-2.5 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
          {locus.question && (
            <h3 className="font-english text-[15px] font-semibold"
              style={{ color: 'var(--body-text, rgba(255,255,255,0.9))' }}>
              {locus.question.en}
            </h3>
          )}
          {locus.question?.ar && (
            <p className="font-arabic text-[15.5px] leading-[1.95] mt-1.5 text-right" dir="rtl" translate="no"
              style={{ color: 'var(--gold-light, #E8D4A0)', textAlign: 'right' }}>
              {locus.question.ar}
            </p>
          )}
          {speaker && (
            <p className="font-english text-[12px] mt-1" style={{ color: 'var(--body-sub, rgba(255,255,255,0.75))' }}>
              {speaker}
            </p>
          )}
        </div>
      )}

      <div className="px-4 py-4">
        {hasBody ? (
          <>
            {pairs.map(({ ar, en }, i) => (
            <div key={i} className={i > 0 ? 'mt-6' : undefined}>
            {ar && (
              <p className="font-arabic text-[17px] leading-[2.05] mb-3 text-right" dir="rtl" translate="no"
                style={{ color: 'var(--body-text, rgba(255,255,255,0.88))', textAlign: 'right', whiteSpace: 'pre-line' }}>
                {rubricate(ar)}
              </p>
            )}
            {en && enLabel && i === 0 && (
              <p className="font-english text-[10.5px] uppercase tracking-[0.12em] mb-0.5"
                style={{ color: 'var(--body-faint, rgba(255,255,255,0.45))' }}>
                {enLabel}
              </p>
            )}
            {en && (
              <p className="font-english text-[15px] leading-relaxed"
                style={{ color: 'var(--body-faint, rgba(255,255,255,0.68))' }}>
                {rubricate(en, true)}
              </p>
            )}
            </div>
            ))}
            {excerpt?.href && !hideCitation && (
              <Link href={excerpt.href}
                className="inline-block mt-3 font-english text-[12px] text-gold/70 hover:text-gold underline">
                Read in context →
              </Link>
            )}
            {!hideCitation && (
              <a href={`/get-involved?about=error&ref=${encodeURIComponent(`${shortTitle(work)}${where ? `, ${where}` : ''} (Q ${link.surah}:${link.ayahStart})`)}`}
                className="folio-report">Report an error</a>
            )}
          </>
        ) : (
          <p className="font-english text-[13.5px] leading-relaxed"
            style={{ color: 'var(--body-faint, rgba(255,255,255,0.6))' }}>
            {lessonHref && (
              <Link href={lessonHref} className="text-gold/70 hover:text-gold underline">
                Read Lesson {lessonId} →
              </Link>
            )}
          </p>
        )}
      </div>

      {!hideCitation && <p className="px-4 pb-3.5 -mt-1 font-english text-[12px]"
        style={{ color: 'var(--body-faint, rgba(255,255,255,0.45))' }}>
        <Link href={titleHref} className="italic hover:text-gold" style={{ color: 'var(--body-faint, rgba(255,255,255,0.6))' }}>
          {shortTitle(work)}
        </Link>
        {date && <>, {date}</>}
        {where && <>, {where}</>}
        {witness.medium === 'audio' && <> (audio)</>}
      </p>}
    </article>
  );
}

/**
 * The Qurʾān inside a passage in red, as a copyist rubricates the lemmata:
 * whatever the edition brackets in ( ), { }, « » or ⟨ ⟩ quotation marks.
 */
function rubricate(text: string, english = false): ReactNode[] {
  const out: ReactNode[] = [];
  // In the English only «…» is Qurʾān; its ( ) hold references and terms.
  const re = english ? /«[^«»]{2,}?»/g : /[({«][^(){}«»]{2,}?[)}»]/g;
  let last = 0;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<span key={m.index} className="folio-lemma">{m[0]}</span>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  // The compiler's footnote numbers ("[1]") stay out of the excerpt.
  return out.map(n => typeof n === 'string' ? n.replace(/\s?\[\d{1,2}\]/g, '') : n);
}
