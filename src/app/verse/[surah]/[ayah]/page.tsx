import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SURAH_LIST } from '@/lib/verseRanges';
import { getLesson } from '@/lib/lessons';
import { commentaryParagraphs, curatedFatihaPair } from '@/lib/niasseVerseExcerpt';
import { BILINGUAL_ALIGNMENT } from '@/lib/bilingualAlignment';
import { fixQuranOcr } from '@/lib/textInject';
import { EDITION_LABEL, formatRef, lessonRef, suraRef } from '@/lib/edition';
import verseText from '@/data/verse_text.json';
import verseTranslation from '@/data/verseTranslation.json';
import {
  ACT_HEADING,
  ACT_HEADING_AR,
  getVerseEntries,
  groupByAct,
  splitBySpeaker,
  type VerseEntry,
  CORPUS_VERSE_LINKS,
  wordsDate,
} from '@/lib/corpus';
import VerseLocusCard, { shortTitle, type LocusExcerpt } from '@/components/VerseLocusCard';
import { fatwaVerseExcerpt } from '@/lib/fatwaVerseExcerpts';
import VerseNavigator from '@/components/VerseNavigator';
import { openAtVerse } from '@/lib/verseInParagraph';
import Fold from '@/components/Fold';
import Rose from '@/components/Rose';
import { preload } from 'react-dom';
import SelectionActions from '@/components/SelectionActions';
import SourceComparison from '@/components/SourceComparison';
import { comparisonsForVerse } from '@/lib/sourceComparison';

// /verse/[surah]/[ayah] -- every place in the corpus where Shaykh Ibrāhīm
// engages this verse.
//
// The reader at /lesson/[id] and /surah/[id] is keyed on the lesson, which is
// one printed edition of one work. This route inverts the key. It exists
// because the answer to "what did he say about Q 24:35" is not in one book: it
// is in the 1956 Shaʿbān sessions, the 1964 Ramaḍān cycle, sixty-two
// untranscribed Wolof cassettes, and the doctrinal prose of Kāshif al-ilbās,
// and no printed edition can put those on one page.
//
// PRERENDERING. Indexing every āya the Fī Riyāḍ matcher touches would mean
// thousands of static pages for a route whose interest is cross-corpus, so
// Every āya is built ahead of time. Rendering the rest on demand made Vercel's
// servers rebuild some 5,860 pages after each deploy as crawlers walked the
// sitemap, which ran the Hobby plan past its CPU allowance (Dec 2026).

const VERSES = verseText as unknown as Record<string, { ar: string; en: string }>;

// Editorial renderings. See src/data/verseTranslation.json for the method
// note; the short version is that the bāʾ is read instrumentally throughout,
// which is why 1:1 is "By Allah's Name" and not "In the name of Allah".
const TRANSLATOR = (verseTranslation as { _translator: string })._translator;
const BASE_TRANSLATOR = 'tr. M. M. Pickthall';
const RENDERINGS = (verseTranslation as unknown as {
  verses: Record<string, { en: string; note?: string }>;
}).verses;

/** Cap on how many Fī Riyāḍ lessons a single page will open to build snippets. */
const MAX_LESSON_READS = 6;
/**
 * How much of the Shaykh's paragraph the card shows before the deep link.
 *
 * The median commentary paragraph runs to about 1,400 characters, so the old
 * 260 showed a fifth of one and cut it mid-word -- enough to prove a match,
 * not enough to read. Fī Riyāḍ is published here under rights AK holds, so the
 * only real constraint is the page, and 900 characters carries most of an
 * argument while leaving "Read in context" something to do.
 */
const SNIPPET_CHARS = 900;

/**
 * A paragraph in the transcription can open on the tail of the previous
 * sentence ("مشربهم. وهذه الآية …"). When the paragraph before it does not
 * close on a sentence mark, drop that tail so the excerpt opens where a
 * sentence does.
 */
function startAtSentence(raw: string | undefined, prev: string | undefined): string | undefined {
  if (!raw || !prev) return raw;
  if (/[.!؟:»"”)\]]\s*$/.test(prev.trim())) return raw;
  const m = raw.slice(0, 160).match(/[.!؟:]\s+/);
  return m && m.index !== undefined ? raw.slice(m.index + m[0].length) : raw;
}

/**
 * The mirror of startAtSentence: a paragraph can stop mid-sentence where the
 * printed page broke ("… في جانب"). Carry on into the next paragraph as far
 * as its first sentence mark, so the excerpt closes where a sentence does.
 */
function endAtSentence(raw: string, next: string | undefined): string {
  if (!next || /[.!؟:»"”)\]]\s*$/.test(raw.trim())) return raw;
  // A compiler's footnote mark ("للحق[48]") closes a clause as surely as a
  // full stop does; the mark itself is left out.
  const m = next.slice(0, 300).match(/[.!؟:]|\[\d+\]/);
  if (!m || m.index === undefined) return raw;
  const tail = m[0].startsWith('[') ? next.slice(0, m.index) : next.slice(0, m.index + 1);
  return `${raw.trimEnd()} ${tail.trimEnd()}`;
}

/**
 * Cut at the last sentence mark before the limit, so a snippet ends on a full
 * sentence; fall back to the last word break only when no sentence ends in the
 * second half of the window.
 */
function trimToWord(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  let end = -1;
  const re = /[.!؟:]\s/g;
  for (let m = re.exec(cut); m; m = re.exec(cut)) end = m.index + 1;
  if (end > max * 0.5) return cut.slice(0, end).trimEnd();
  const space = cut.lastIndexOf(' ');
  return (space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd();
}

/**
 * The English paragraphs of a translated lesson, in order, as plain text.
 * Paired with the Arabic through the translator's alignment
 * (bilingualAlignment.ts), paragraph to paragraph.
 */
function englishParagraphs(html: string | undefined): string[] {
  if (!html) return [];
  const out: string[] = [];
  for (const p of html.split(/(?=<p[^>]*>)/)) {
    if (!/<p[^>]*\bclass="[^"]*\ben-para\b[^"]*"/.test(p)) continue;
    const t = p.replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#x27;|&rsquo;/g, '’')
      .replace(/&quot;/g, '"').replace(/\[\d+\]/g, '').replace(/\s+/g, ' ')
      .replace(/\s+([,;:.])(?=\s|$)/g, '$1').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
    if (t) out.push(t);
  }
  return out;
}

export async function generateStaticParams() {
  return Object.keys(VERSES).map(k => {
    const [surah, ayah] = k.split(':');
    return { surah, ayah };
  });
}

// A reference outside the Qurʾān is a 404, not a page built on request.
export const dynamicParams = false;

// How far the corpus beyond Fī Riyāḍ actually reaches. Counted here rather than
// written in, because a hand-typed figure goes stale the moment a locus is added.
const OTHER_WORK_VERSES = (() => {
  const seen = new Set<string>();
  for (const l of CORPUS_VERSE_LINKS) {
    for (let a = l.ayahStart; a <= (l.ayahEnd ?? l.ayahStart); a++) seen.add(`${l.surah}:${a}`);
  }
  return seen.size;
})();

export async function generateMetadata({
  params,
}: {
  params: { surah: string; ayah: string };
}) {
  const surah = Number(params.surah);
  const ayah = Number(params.ayah);
  const meta = SURAH_LIST.find(s => s.id === surah);
  if (!meta) return {};
  return {
    title: `Shaykh Ibrāhīm Niasse on Q. ${surah}:${ayah}`,
    description:
      `What Shaykh Ibrāhīm Niasse says about Q. ${surah}:${ayah} (Sūrat ${meta.nameEn}), ` +
      `from his tafsīr and his other works.`,
    alternates: { canonical: `/verse/${surah}/${ayah}` },
    other: {
      citation_title: `Shaykh Ibrāhīm Niasse on Q. ${surah}:${ayah} (Sūrat ${meta.nameEn})`,
      citation_author: 'Niasse, Ibrāhīm',
      citation_journal_title: 'Manṭiq al-Fayḍa: Shaykh Ibrāhīm Niasse and His Students on the Qurʾān',
      citation_publisher: 'niassetafsir.org',
      citation_public_url: `https://niassetafsir.org/verse/${surah}/${ayah}`,
      'DC.contributor': 'Kunateh, Amadu (editor)',
    },
  };
}

export default async function VersePage({
  params,
}: {
  params: { surah: string; ayah: string };
}) {
  const surah = Number(params.surah);
  const ayah = Number(params.ayah);
  const meta = SURAH_LIST.find(s => s.id === surah);
  if (!meta || !Number.isFinite(ayah) || ayah < 1 || ayah > meta.ayahCount) notFound();

  const allEntries = getVerseEntries(surah, ayah);
  const { niasse: entries, school, copied } = splitBySpeaker(allEntries);
  const groups = groupByAct(entries);
  // His uses of this verse in time: one line per work, earliest first, the
  // tafsīr sessions last. Shown only where more than one work uses the verse.
  const KIND_SHORT: Record<string, string> = {
    tafsir: 'explains it', gloss: 'glosses it', prooftext: 'quotes it', juristic: 'cites it as legal proof',
    application: 'applies it', allusion: 'alludes to it', poetic: 'uses it in verse', formula: 'as a set formula',
    lemma: 'quotes it as a heading',
  };
  const byWork = new Map<string, { title: string; date: ReturnType<typeof wordsDate>; kinds: Set<string> }>();
  for (const e of entries) {
    const row = byWork.get(e.work.id) ?? { title: shortTitle(e.work), date: wordsDate(e.work), kinds: new Set<string>() };
    for (const a of e.link.acts) if (KIND_SHORT[a]) row.kinds.add(KIND_SHORT[a]);
    byWork.set(e.work.id, row);
  }
  const chrono = Array.from(byWork.values()).sort((a, b) => (a.date?.year ?? 1e9) - (b.date?.year ?? 1e9) || a.title.localeCompare(b.title));
  const schoolGroups = groupByAct(school);
  const comparisons = comparisonsForVerse(surah, ayah);
  const text = VERSES[`${surah}:${ayah}`];
  // The āya is the largest thing on the page: fetch its face with the page.
  preload('/type/ScheherazadeNew-Regular.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  preload('/type/Alkalami-Regular.woff2', { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' });
  const rendering = RENDERINGS[`${surah}:${ayah}`];

  // Root annotation for this one āya. VERSE_ROOTS is 634 KB and stays on the
  // server: only this verse's array crosses into the client bundle, which is
  // the rule src/lib/volumes.ts exists to enforce.
  //
  // The roots come from the Quranic Arabic Corpus, which is Ḥafṣ, re-keyed to
  // this Warsh text by scripts/align-warsh.mjs. 125 of the 6,236 āyāt differ in
  // word count between the two riwāyāt -- Q 3:133 reads سَارِعُوٓاْ here against
  // Ḥafṣ وَسَارِعُوا, one word fewer -- so a positional map built on Ḥafṣ cannot
  // be laid over this text without that alignment pass.
  const printed = formatRef(suraRef(surah));

  // Resolve Fī Riyāḍ loci to their actual paragraphs, one lesson at a time and
  // capped -- the lesson JSONs are 100-400 KB each and this page must never
  // become the "ship the whole tafsīr" bug in a new place. Nothing here
  // crosses into a client bundle: the page is a server component and only the
  // rendered snippet reaches the browser.
  const excerpts = new Map<string, LocusExcerpt>();
  const lessonLoci = entries
    .filter(e => e.locus.address.lesson !== undefined && !e.locus.textAr)
    .slice(0, MAX_LESSON_READS);
  const lessonIds = Array.from(new Set(lessonLoci.map(e => e.locus.address.lesson as number)));
  const lessonCache = new Map<number, Awaited<ReturnType<typeof getLesson>>>();
  for (const id of lessonIds) lessonCache.set(id, await getLesson(id));

  // Where a curated pair exists, it wins. The Arabic paragraph below is chosen
  // by the matcher and has no English counterpart anywhere in the data, so a
  // card built from it is Arabic-only whatever the lesson's translation state.
  // al-Fātiḥa is the one stretch read verse by verse in both languages
  // (src/lib/lesson1FatihaVerseMap.ts), and that reading is the only matched
  // Arabic-and-English object this site holds. Used once per page: two loci
  // showing the same pair would be the reuse bug wearing a new coat.
  let pairShown = false;
  const usedEnglish = new Set<string>();
  const englishByLesson = new Map<number, string[]>();

  for (const e of lessonLoci) {
    const lessonId = e.locus.address.lesson as number;
    const para = e.locus.address.paragraph;
    const lesson = lessonCache.get(lessonId);
    const body = lesson?.arabicBody || lesson?.arabicText;
    if (!lesson || !body || para === undefined) continue;

    const pair = pairShown
      ? null
      : curatedFatihaPair(lessonId, `${surah}:${ayah}`, text?.ar, body, lesson.englishText);
    if (pair) {
      pairShown = true;
      const arCut = pair.ar !== null && pair.ar.length > SNIPPET_CHARS;
      const enCut = pair.en !== null && pair.en.length > SNIPPET_CHARS;
      excerpts.set(e.locus.id, {
        ar: pair.ar === null ? null : arCut ? trimToWord(pair.ar, SNIPPET_CHARS) : pair.ar,
        en: pair.en === null ? null : enCut ? trimToWord(pair.en, SNIPPET_CHARS) : pair.en,
        href: `/lesson/${lessonId}#ar-para-${pair.anchorPara}`,
        truncated: arCut || enCut,
        printedRef: formatRef(lessonRef(lessonId)),
      });
      continue;
    }

    const paras = commentaryParagraphs(body);
    const whole = startAtSentence(paras[para], paras[para - 1]);
    if (!whole) continue;
    // Open the excerpt where he reaches this āya, when it lies deeper in the
    // paragraph than the excerpt would otherwise reach.
    const at = openAtVerse(whole, text?.ar, SNIPPET_CHARS * 0.5);
    // A one-line paragraph is not a reading; carry on into the next ones
    // (at most two) so the excerpt says something without a click.
    let opened = at.text;
    let next = para + 1;
    while (opened.length < 450 && next < paras.length && next <= para + 2) {
      opened = `${opened.trimEnd()}\n${paras[next]}`;
      next++;
    }
    const raw = endAtSentence(opened, paras[next]);
    const truncated = raw.length > SNIPPET_CHARS;
    // English, for a translated lesson, where the Arabic shown is the whole
    // paragraph the alignment pairs (not cut at either end, at most a clause
    // carried over from the next paragraph), and each English paragraph once
    // per page, so one translation never sits under two different excerpts.
    // English, for a translated lesson (AK, 12 Dec 2026: show it under the
    // Arabic): the English of the aligned block holding this paragraph, opened
    // where it cites this āya, each English block once per page.
    let en: string | undefined;
    let enCut = false;
    const al = lesson.hasEnglish ? BILINGUAL_ALIGNMENT[lessonId] : undefined;
    if (al) {
      const block = al.blocks.find(b => b.arabicIndices.includes(para));
      const key = `${lessonId}:${block?.englishIndices.join(',')}`;
      if (block && block.englishIndices.length && !usedEnglish.has(key)) {
        const ens = englishByLesson.get(lessonId) ?? englishParagraphs(lesson.englishText ?? undefined);
        englishByLesson.set(lessonId, ens);
        let t = block.englishIndices.map(i => ens[i]).filter(Boolean).join(' ');
        const cite = t.search(new RegExp(`\\(Q\\.? ?${surah}:(\\d+[–-])?${ayah}\\b`));
        if (cite > SNIPPET_CHARS * 0.5) {
          // back to the first « after the previous citation: where his gloss
          // of this āya begins, when he quotes it clause by clause
          const prev = t.lastIndexOf('(Q.', cite - 1);
          const q = t.indexOf('«', prev < 0 ? 0 : prev);
          let from = q >= 0 && q <= cite ? q : cite;
          const dot = Math.max(t.lastIndexOf('. ', from), t.lastIndexOf('? ', from), t.lastIndexOf('! ', from));
          if (dot >= 0 && from - dot < 300) from = dot + 2;
          t = '… ' + t.slice(from);
        }
        if (t.length > SNIPPET_CHARS) { t = trimToWord(t, SNIPPET_CHARS); enCut = true; }
        if (t) { en = t; usedEnglish.add(key); }
      }
    }
    excerpts.set(e.locus.id, {
      ar: (at.cut ? '… ' : '') + fixQuranOcr(raw.length > SNIPPET_CHARS ? trimToWord(raw, SNIPPET_CHARS) : raw),
      ...(en ? { en } : {}),
      href: `/lesson/${lessonId}#ar-para-${para}`,
      truncated: truncated || enCut,
      printedRef: formatRef(lessonRef(lessonId)),
    });
  }

  // Per-verse cuts from the fatāwā. The locus already carries a default
  // excerpt; this replaces it where the answer expounds this particular āya.
  for (const e of entries) {
    const cut = fatwaVerseExcerpt(e.locus.id, surah, ayah);
    if (!cut) continue;
    excerpts.set(e.locus.id, { ar: cut.ar ?? null, en: cut.en ?? null });
  }

  // What the cards will actually print, which is not what `hasText` grades.
  // `hasText` is a property of the locus; whether a snippet resolves is a
  // property of this render. A paragraph index that no longer lands inside its
  // lesson, and every locus past MAX_LESSON_READS, carry hasText and show an
  // empty box, so counting them said "9 of 9 text available" over six snippets
  // and three blanks. Mirror VerseLocusCard's own test instead.

  // The margin: every passage that is not Fī Riyāḍ, his other works first,
  // then his students', then what he copied. Shown only on a wide screen,
  // where the same passages are hidden from the text block.
  const seenMargin = new Set<string>();
  const marginEntries = [
    ...groups.flatMap(g => g.entries).filter(e => e.work.id !== 'fi-riyad'),
    ...schoolGroups.flatMap(g => g.entries),
    ...copied,
  ].filter(e => { const k = e.locus.id; if (seenMargin.has(k)) return false; seenMargin.add(k); return true; });

  return (
    <main className="folio-verse-page max-w-3xl mx-auto px-4 pb-32 pt-4" dir="ltr">

      <VerseNavigator
        surahs={SURAH_LIST.map(s => ({ id: s.id, name: s.nameEn, ayahCount: s.ayahCount }))}
        surah={surah} ayah={ayah}
      />

      {/* On a wide screen the page is a glossed folio: his tafsīr in the
          text block, his other works and his students' in the margin. */}
      <div className="folio-verse-grid"><div className="folio-verse-main">

      {/* ── the verse ───────────────────────────────────────── */}
      <div className="folio-verse-head">
        <p className="folio-surah-ar" dir="rtl" lang="ar">سورة {meta.nameAr}</p>
        <p className="folio-surah-en">
          <Link href={`/surah/${surah}`}>Sūrat {meta.nameEn}</Link> · Q. {surah}:{ayah}
        </p>
        <h1 className="folio-verse-h1">Shaykh Ibrāhīm Niasse on Q. {surah}:{ayah}</h1>


        {/* The āya stands as plain text. A lexicon panel used to sit on its
            words; its dictionaries named no printed edition, and the page
            leads with what Shaykh Ibrāhīm says, not with a word study. */}
        <div className="verse-frame">
        {text?.ar && (
          <p className="font-arabic text-[26px] leading-[2] mb-3" dir="rtl" translate="no"
            style={{ color: 'var(--body-text, rgba(255,255,255,0.92))', textAlign: 'center' }}>
            {text.ar} <Rose n={ayah} size={36} />
          </p>
        )}
        {/* The English is never unattributed. AK's renderings carry
            interpretive weight -- the bāʾ read instrumentally, faʿīl's
            active/passive ambiguity made explicit -- and a reader has to be
            able to see that they are reading a construal rather than a
            report. Where he has not yet rendered a verse the base translation
            shows, named as such, so the two are never confused. Same
            discipline the loci use for Niasse against his students. */}
        {rendering ? (
          <>
            <p className="font-english text-[15px] italic"
              style={{ color: 'var(--body-text, rgba(255,255,255,0.82))' }}>
              {rendering.en}
            </p>
            <p className="font-english text-[11.5px] mt-1.5"
              style={{ color: 'var(--gold-light, #E8D4A0)' }}>
              Rendered by {TRANSLATOR}
            </p>
            {text?.en && (
              <p className="font-english text-[12.5px] italic mt-2"
                style={{ color: 'var(--body-faint, rgba(255,255,255,0.42))' }}>
                {text.en} <span className="not-italic">— {BASE_TRANSLATOR}</span>
              </p>
            )}
          </>
        ) : (
          text?.en && (
            <p className="font-english text-[15px] italic"
              style={{ color: 'var(--body-faint, rgba(255,255,255,0.55))' }}>
              {text.en} <span className="not-italic text-[12px]">— {BASE_TRANSLATOR}</span>
            </p>
          )
        )}
        </div>

      </div>

      {/* Both branches that used to stand here — "No locus recorded for this
          verse yet" and "Nothing from Shaykh Ibrāhīm on this verse yet" — were
          unreachable. getVerseEntries appends a session-coverage entry wherever
          no Fī Riyāḍ entry stands, the fifty-six sessions tile 1:1 to 114:6 with
          no gaps, and that entry is always his, so allEntries and entries were
          never empty for any of the 6,236. The copy they carried now sits on
          the coverage card in VerseLocusCard, where a reader will see it. */}

      {/* ── the acts ──────────────────────────────────────── */}
      {chrono.length > 1 && (
        <section className="mb-3 border-b" style={{ borderColor: 'rgba(201,168,76,0.18)' }}>
          <Fold summary={<>
            <h2 className="folio-rubric folio-rubric-inline">
              <span className="folio-rubric-en">Across his works, by date</span>
              <span className="folio-rubric-ar" dir="rtl">في سائر آثاره</span>
            </h2>
            <span className="ml-auto font-english text-[11px] text-gold/50">{chrono.length}</span>
          </>}>
            <ol className="font-english text-[13.5px] space-y-1.5 mb-2" style={{ color: 'var(--body-sub, rgba(255,255,255,0.8))' }}>
              {chrono.map(r => (
                <li key={r.title} className="flex gap-3">
                  <span className="shrink-0 w-[7.5rem] text-gold/80 tabular-nums">{r.date?.label ?? 'Date not known'}</span>
                  <span><em>{r.title}</em>{r.kinds.size > 0 && <span style={{ color: 'var(--body-faint, rgba(255,255,255,0.5))' }}> · {Array.from(r.kinds).join(', ')}</span>}</span>
                </li>
              ))}
            </ol>
          </Fold>
        </section>
      )}

      {/* Each kind of passage folds; the first stands open and opening
          another shuts it, so a heavily treated verse stays a short page. */}
      {groups.map((group, gi) => (
        <section key={group.act} className={`mb-3 border-b${group.entries.every(e => e.work.id !== 'fi-riyad') ? ' folio-other' : ''}`} style={{ borderColor: 'rgba(201,168,76,0.18)' }}>
          <Fold defaultOpen={gi === 0} group="verse-section" summary={<>
            <h2 className="folio-rubric folio-rubric-inline">
              <span className="folio-rubric-en">{ACT_HEADING[group.act]}</span>
              <span className="folio-rubric-ar" dir="rtl">{ACT_HEADING_AR[group.act]}</span>
            </h2>
            <span className="ml-auto font-english text-[11px] text-gold/50">{group.entries.length}</span>
          </>}>
          {group.entries.map((entry, i) => {
            // A run of passages from the same lesson or page carries one
            // citation and one link, printed under its last passage.
            const place = (e: typeof entry) =>
              `${e.work.id}|${e.locus.address.lesson ?? e.locus.address.raw ?? e.locus.id}`;
            const next = group.entries[i + 1];
            const sameAsNext = next !== undefined && place(next) === place(entry);
            let start = i;
            while (start > 0 && place(group.entries[start - 1]) === place(entry)) start--;
            const ex = excerpts.get(entry.locus.id);
            const firstHref = excerpts.get(group.entries[start].locus.id)?.href;
            return (
              <VerseLocusCard
                key={`${entry.locus.id}-${entry.link.acts.join('+')}`}
                entry={entry}
                excerpt={ex && firstHref ? { ...ex, href: firstHref } : ex}
                hideCitation={sameAsNext}
              />
            );
          })}
          </Fold>
        </section>
      ))}

      {comparisons.length > 0 && <SourceComparison entries={comparisons} />}

      {schoolGroups.length > 0 && (
        <section className="folio-other mt-8 border-b" style={{ borderColor: 'rgba(201,168,76,0.18)' }}>
          <Fold group="verse-section" summary={<>
            <h2 className="folio-rubric folio-rubric-inline">
              <span className="folio-rubric-en">Commentaries of his students</span>
              <span className="folio-rubric-ar" dir="rtl">قال تلامذته</span>
            </h2>
            <span className="ml-auto font-english text-[11px] text-gold/50">
              {schoolGroups.reduce((n, g) => n + g.entries.length, 0)}
            </span>
          </>}>
          <p className="font-english text-[13px] italic mb-5"
            style={{ color: 'var(--body-sub, rgba(255,255,255,0.78))' }}>
            How scholars of the Fayḍa who learned from him read the same verse. These are their
            words, not his.
          </p>
          {schoolGroups.map(g => g.entries.map(entry => (
            <VerseLocusCard key={`school-${entry.locus.id}-${entry.link.acts.join('+')}`} entry={entry} />
          )))}
          </Fold>
        </section>
      )}

      {copied.length > 0 && (
        <section className="folio-other mt-14 pt-8 border-t" style={{ borderColor: 'rgba(201,168,76,0.25)' }}>
          <h2 className="folio-rubric">
            <span className="folio-rubric-en">Commentaries he copied</span>
            <span className="folio-rubric-ar" dir="rtl">نقول</span>
          </h2>
          <p className="font-english text-[13px] italic mb-5"
            style={{ color: 'var(--body-sub, rgba(255,255,255,0.78))' }}>
            Not Shaykh Ibrāhīm&rsquo;s words. Other authors&rsquo; treatment of this verse, which he
            transcribed into his own works — evidence of what he read and chose to pass on. Each card
            names the author speaking.
          </p>
          {copied
            .slice()
            .sort((a, b) => a.year - b.year)
            .map(entry => (
              <VerseLocusCard key={`copied-${entry.locus.id}`} entry={entry} />
            ))}
        </section>
      )}


      </div>
      {marginEntries.length > 0 && (
        <aside className="folio-margin" aria-label="In his other works and his students'">
          <h2 className="folio-rubric"><span className="folio-rubric-en">In his other works</span><span className="folio-rubric-ar" dir="rtl">حواشٍ</span></h2>
          <Fold defaultOpen={marginEntries.length <= 2} summary={<span className="font-english text-[13px]" style={{ color: 'var(--body-sub, rgba(232,232,224,0.70))' }}>{marginEntries.length} passage{marginEntries.length === 1 ? '' : 's'}</span>}>
          {marginEntries.map(entry => {
            const ex = excerpts.get(entry.locus.id);
            return <VerseLocusCard key={`m-${entry.locus.id}-${entry.link.acts.join('+')}`} entry={entry} excerpt={ex} />;
          })}
          </Fold>
        </aside>
      )}
      </div>

      <SelectionActions
        citation={`Shaykh Ibrāhīm Niasse on Q. ${surah}:${ayah}, Manṭiq al-Fayḍa, ed. Amadu Kunateh. niassetafsir.org/verse/${surah}/${ayah}`}
        reportRef={`Q. ${surah}:${ayah}`}
      />
      {/* The catchword: as at the foot of a manuscript leaf, the first words
          of the next āya, which open it. */}
      {(() => {
        const prev = ayah > 1 ? [surah, ayah - 1] : surah > 1 ? [surah - 1, SURAH_LIST[surah - 2].ayahCount] : null;
        const next = ayah < meta.ayahCount ? [surah, ayah + 1] : surah < 114 ? [surah + 1, 1] : null;
        const nextWords = next ? (VERSES[`${next[0]}:${next[1]}`]?.ar ?? '').replace(/[۞]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).join(' ') : '';
        return (
          <nav className="folio-catch" aria-label="Neighbouring verses">
            {prev ? <Link href={`/verse/${prev[0]}/${prev[1]}`} className="folio-catch-prev">← {prev[0]}:{prev[1]}</Link> : <span />}
            {next ? (
              <Link href={`/verse/${next[0]}/${next[1]}`} className="folio-catch-next">
                <span className="folio-catch-word" dir="rtl" lang="ar">{nextWords}</span>
                <span className="folio-catch-ref">next · {next[0]}:{next[1]}</span>
              </Link>
            ) : <span />}
          </nav>
        );
      })()}

    </main>
  );
}

function Stat({ n, label }: { n: string; label: string }) {
  return (
    <div>
      <div className="font-english text-[22px] font-semibold leading-none tracking-tight"
        style={{ color: 'var(--body-text, rgba(255,255,255,0.9))' }}>
        {n}
      </div>
      <div className="font-english text-[11px] mt-1"
        style={{ color: 'var(--body-faint, rgba(255,255,255,0.4))' }}>
        {label}
      </div>
    </div>
  );
}

function NeighbourNav({ surah, ayah, max }: { surah: number; ayah: number; max: number }) {
  return (
    <nav className="flex justify-between items-center mt-10 pt-5 border-t font-english text-[12.5px]"
      style={{ borderColor: 'rgba(255,255,255,0.10)' }}>
      {ayah > 1 ? (
        <Link href={`/verse/${surah}/${ayah - 1}`} className="text-gold/70 hover:text-gold">
          ← {surah}:{ayah - 1}
        </Link>
      ) : <span />}
      <Link href={`/surah/${surah}`}
        style={{ color: 'var(--body-faint, rgba(255,255,255,0.45))' }}
        className="hover:text-gold">
        Sūrah {surah}
      </Link>
      {ayah < max ? (
        <Link href={`/verse/${surah}/${ayah + 1}`} className="text-gold/70 hover:text-gold">
          {surah}:{ayah + 1} →
        </Link>
      ) : <span />}
    </nav>
  );
}

export type { VerseEntry };
