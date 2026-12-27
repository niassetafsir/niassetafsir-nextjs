import Link from 'next/link';
import SearchForm from '@/components/SearchForm';
import { SURAH_LIST } from '@/lib/verseRanges';
import { beyondIndex, studentIndex } from '@/lib/homeShowcase';
import OpenAt from '@/components/OpenAt';
import Rose from '@/components/Rose';

const TEXT = 'var(--body-text, rgba(232,232,224,0.90))';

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
  const beyond = beyondIndex();
  const { works: students, verses: studentVerses } = studentIndex();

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
      {/* The title on the paper, in the Kano hand, over one tooled band. */}
      <section className="folio-title">
        <h1 className="folio-title-ar" dir="rtl">منطق الفيضة</h1>
        <p className="folio-title-sub" dir="rtl">مَجْمُوعُ التَّفْسِيرِ لِصَاحِبِ الفَيْضَةِ وَأَصْحَابِهِ</p>
        <p className="folio-title-en">Manṭiq al-Fayḍa · The Speech of the Flood</p>
        <p className="folio-title-en" style={{ marginTop: 2 }}>The tafsīr of Shaykh Ibrāhīm Niasse, in his own voice.</p>
        <p className="folio-title-en" style={{ marginTop: 6, fontStyle: 'normal', fontSize: 13.5 }}>
          <Link href="/about" className="hover:text-gold underline underline-offset-4 decoration-1">About this site and its name</Link>
        </p>
      </section>

      <section className="folio-home max-w-3xl mx-auto px-5 pt-6 pb-9 text-center">
        <p className="font-english text-[15px] sm:text-lg leading-relaxed mb-5" style={{ color: TEXT }}>
          Shaykh Ibrāhīm Niasse explained the Qurʾān throughout his life: in the Ramaḍān
          lessons of 1964, which cover the whole Qurʾān, and in sermons, letters, treatises and answers
          to questions. <em>Manṭiq al-Fayḍa</em> gathers these explanations, with the commentaries of his
          students, verse by verse. Every passage here explains a verse: what it means, or how it is to
          be read. Open any verse to follow how Shaykh Ibrāhīm and his students read it across works
          and decades.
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

      </section>

    </main>
  );
}
