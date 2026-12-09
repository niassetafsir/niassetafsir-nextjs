import Link from 'next/link';
import SearchForm from '@/components/SearchForm';
import { SURAH_LIST } from '@/lib/verseRanges';
import { showcaseCards, SHOWCASE_VERSE, beyondIndex, studentIndex } from '@/lib/homeShowcase';
import topicsData from '@/data/topics.json';
import OpenAt from '@/components/OpenAt';
import Rose from '@/components/Rose';

const FAINT = 'var(--body-faint, rgba(232,232,224,0.45))';
const SUB = 'var(--body-sub, rgba(232,232,224,0.70))';
const TEXT = 'var(--body-text, rgba(232,232,224,0.90))';
const GOLD = 'var(--gold, #C9A84C)';

/**
 * Homepage.
 *
 * Leads with the claim, then the text, then the coverage table.
 *
 * It used to lead with two dropdowns -- "Jump to a verse" and "Read a sūrah" --
 * doing nearly the same thing, no text anywhere, and its only statement of what
 * the site is sat in 12px grey beneath a picker: "Covers al-Fātiḥa & al-Baqara
 * 1-202 so far". That sentence describes the *translation's* reach and read as
 * though it described the site's, so a visitor concluded there were two sūras
 * here. The Arabic edition is complete -- all 56 lessons -- and that, the
 * strongest claim available, appeared nowhere.
 *
 * Coverage numbers are counted from the data at build time (src/lib/coverage.ts)
 * rather than written by hand, so this page cannot drift from the files.
 */

export default async function HomePage() {
  const cards = await showcaseCards();
  const beyond = beyondIndex();
  const { works: students, verses: studentVerses } = studentIndex();
  const topics = (topicsData as { topics: { slug: string; title: string; termAr: string }[] }).topics;

  return (
    <main className="pb-20" dir="ltr">

      {/* ---- Claim ----
          The site is Manṭiq al-Fayḍa: every place Shaykh Ibrāhīm explains a
          verse, across his works (a verse he only quotes is left out). Fī Riyāḍ al-Tafsīr is the largest of those works and
          has its own reader below, but it is one work in the corpus, not the
          corpus. The verse lookup comes first because the āya is the key the
          whole collection is indexed on. No birth year: the documents give
          mid-Rajab 1320 (October 1902) against the 1900 of most secondary
          literature, and the site should not settle that in a subtitle. */}
      {/* The cover: a manuscript satchel (jild) in tooled leather, after the
          bags West African scholars carried their loose folios in. */}
      <section className="folio-satchel">
        <div className="folio-band folio-band-ochre" aria-hidden />
        <div className="folio-satchel-inner">
          <h1 className="folio-satchel-title" dir="rtl">منطق الفيضة</h1>
          <p className="folio-satchel-sub" dir="rtl">مَجْمُوعُ التَّفْسِيرِ لِصَاحِبِ الفَيْضَةِ وَأَصْحَابِهِ</p>
          <p className="folio-satchel-en">Manṭiq al-Fayḍa · Shaykh Ibrāhīm Niasse and His Students on the Qurʾān</p>
          <div className="folio-band folio-band-ochre folio-band-short" aria-hidden />
        </div>
        <span className="folio-satchel-knot" aria-hidden />
      </section>

      <section className="folio-home max-w-3xl mx-auto px-5 pt-6 pb-9 text-center">
        <p className="font-english text-[15px] sm:text-lg leading-relaxed mb-5" style={{ color: TEXT }}>
          Shaykh Ibrāhīm Niasse (1900–1975) explained the Qurʾān throughout his life: in his 1964 Ramaḍān
          sessions covering the entire Qurʾān, as well as in sermons, letters, treatises, and responses
          to questions put to him. This collection brings these explanations together with the
          commentaries of his students, organized verse by verse. Readers can follow how Shaykh Ibrāhīm
          and his students interpreted a given verse across different works and decades.
        </p>

        {/* Straight to a verse: sūra, then āya, as one line of prose. */}
        <OpenAt surahs={SURAH_LIST.map(s => ({ id: s.id, name: s.nameEn, ayahCount: s.ayahCount }))} />

        <div className="folio-ask">
          <span className="folio-ask-label" dir="rtl" aria-hidden>سَل</span>
          <SearchForm ayahCounts={SURAH_LIST.map(s => s.ayahCount)} />
        </div>

        <h2 className="folio-rubric"><span className="folio-rubric-en">Contents</span><span className="folio-rubric-ar" dir="rtl">الفهرس</span></h2>
        <ol className="folio-fihris">
          {[
            { href: '/read', ar: 'فِي رِيَاضِ التَّفْسِير', en: 'Fī Riyāḍ al-Tafsīr',
              body: 'The 56 recorded lessons in which Shaykh Ibrāhīm explained the whole Qurʾān during Ramaḍān 1964. Read the Arabic text lesson by lesson, with English translations and recordings where available.', count: '56 lessons' },
            { href: '/beyond', ar: 'تَفْسِيرُهُ فِي سَائِرِ آثَارِه', en: 'Beyond Fī Riyāḍ al-Tafsīr',
              body: 'Where he explains a verse outside the 1964 lessons: in sermons, sessions, letters and treatises. Each passage is linked to its verse, work and page.',
              count: `${beyond.verses} verses in ${beyond.works.length} works` },
            { href: '/students', ar: 'تَفَاسِيرُ تَلَامِذَتِه', en: 'Commentaries of His Students',
              body: 'Qurʾānic interpretations by scholars of the Fayḍa who learned from Shaykh Ibrāhīm. Read their explanations alongside his own wherever they address the same verses.',
              count: `${studentVerses} verses in ${students.length} ${students.length === 1 ? 'work' : 'works'}` },
          ].map((p, i) => (
            <li key={p.href}>
              <Link href={p.href} className="folio-fihris-row">
                <Rose n={i + 1} size={30} />
                <span className="folio-fihris-text">
                  <span className="folio-fihris-ar" dir="rtl" lang="ar">{p.ar}</span>
                  <span className="folio-fihris-en">{p.en}</span>
                  <span className="folio-fihris-body">{p.body}</span>
                </span>
                <span className="folio-fihris-count">{p.count}</span>
              </Link>
            </li>
          ))}
        </ol>

        <h2 className="folio-rubric"><span className="folio-rubric-en">What he says about</span><span className="folio-rubric-ar" dir="rtl">مواضيع</span></h2>
        <ul className="folio-topics">
          {topics.map(t => (
            <li key={t.slug}>
              <Link href={`/topics/${t.slug}`}>
                <span className="folio-topics-ar" dir="rtl" lang="ar">{t.termAr}</span>
                <span className="folio-topics-en">{t.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---- One verse, three works ----
          What a search returns, shown rather than described: Āyat al-Kursī
          as he expounds it, recites it and versifies it. Read from the corpus
          at build time (src/lib/homeShowcase.ts). */}
      {cards.length > 0 && (
        <section className="max-w-3xl mx-auto px-5 pb-12">
          <h2 className="folio-rubric"><span className="folio-rubric-en">One verse, across his works · {SHOWCASE_VERSE.name}, Q {SHOWCASE_VERSE.surah}:{SHOWCASE_VERSE.ayah}</span><span className="folio-rubric-ar" dir="rtl">آية في آثاره</span></h2>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {cards.map(c => (
              <li key={c.title}>
                <Link href={c.href}
                  className="folio-note flex flex-col h-full">
                  <span className="folio-note-kind">{c.kind}</span>
                  <span className="font-english text-[14px] font-semibold leading-snug" style={{ color: TEXT }}>{c.title}</span>
                  <span className="font-english text-[12px] mb-3" style={{ color: FAINT }}>{c.where}</span>
                  <span className="font-arabic text-[16px] leading-[1.95] mb-2" dir="rtl" lang="ar" style={{ color: TEXT }}>{c.ar}</span>
                  {c.en && (
                    <span className="font-english text-[13px] leading-relaxed mt-auto" style={{ color: SUB }}>{c.en}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-center mt-4">
            <Link href={`/verse/${SHOWCASE_VERSE.surah}/${SHOWCASE_VERSE.ayah}`}
              className="font-english text-sm font-medium py-2 inline-block transition-opacity hover:opacity-75"
              style={{ color: GOLD }}>
              Everything he says on {SHOWCASE_VERSE.name} →
            </Link>
          </p>
        </section>
      )}

    </main>
  );
}
