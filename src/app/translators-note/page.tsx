import Link from 'next/link';
import type { Metadata } from 'next';
import { getEditionFacts } from '@/lib/coverage';
import Fold from '@/components/Fold';

/**
 * How the text was made and how to read it: digitisation, the footnote
 * apparatus, verse ranges, the translation, transliteration and honorifics.
 *
 * This absorbed /editorial-note. The two pages cross-linked each other for the
 * same three translation choices -- the Basmala, ʿabd, al-ḥamdu lillāh -- so a
 * reader following the link found the argument he had just read, in different
 * words. /editorial-note now redirects here.
 *
 * Two figures were corrected against src/data on 20 August 2026: the apparatus
 * holds 1,997 footnotes, not 1,994, and the translation covers Lessons 1-5, not
 * Lessons 1-2.
 */

export const metadata: Metadata = {
  title: 'Editorial Conventions',
  description:
    "How to read the text on niassetafsir.org: the Arabic, whose words are whose, translation and summary, and transliteration.",
  openGraph: {
    title: 'Editorial Conventions | niassetafsir.org',
    description:
      "Editorial principles, digitisation methodology, and translation conventions for the digital edition of Shaykh Ibrāhīm's tafsīr.",
  },
};

export default async function EditorialConventionsPage() {
  const { translatedFirst, translatedLast, translatedCount } = await getEditionFacts();
  return (
    <main className="max-w-3xl mx-auto px-4 pb-24 pt-6" dir="ltr">
      <div className="mb-2">
        <Link href="/about" className="tap font-english text-xs text-white/35 hover:text-gold/60 transition-all">
          ← About
        </Link>
      </div>

      <div className="text-center pb-6 mb-6 border-b border-gold/20">
        <h1 className="font-english text-gold text-2xl font-semibold italic">Editorial Conventions</h1>
        <div className="font-english text-white/50 text-sm mt-2">How to read the texts on this site</div>
      </div>

      <div className="font-english text-white/75 text-base leading-relaxed">

        <p className="mb-3">
          This page explains the editions, translations and editorial conventions used in{' '}
          <em>Manṭiq al-Fayḍa</em>. It distinguishes Shaykh Ibrāhīm&apos;s own words from the work of
          compilers, translators and editors.
        </p>

        <Fold group="conventions" summary={<span className="font-english text-gold text-lg font-semibold">The Arabic Text</span>}>
        <p className="mb-3">
          The Arabic text of <em>Fī Riyāḍ al-Tafsīr</em> is edited by Amadu Kunateh from the 1964
          recordings. The recordings are the manuscript of this edition, its primary witness. The first printed
          edition is consulted beside them. It was compiled by Muḥammad b. al-Shaykh ʿAbd Allāh al-Tijānī (Majmaʿ al-Yamāma, Tunis, 2010, six
          volumes). Where the two differ, the recording governs. The comparison with the recordings is
          still in progress. The lessons appear in the order in which Shaykh Ibrāhīm delivered them.
          Volume and page numbers refer to the ten-volume printing.
        </p>
        <p className="mb-3">
          The Qurʾānic text follows the riwāya of Warsh ʿan Nāfiʿ, the reading widely used in North and
          West Africa. Passages from Shaykh
          Ibrāhīm&apos;s other works follow the editions identified in their individual references.
        </p>

        </Fold>
        <Fold group="conventions" summary={<span className="font-english text-gold text-lg font-semibold">Attribution</span>}>
        <p className="mb-3">
          The commentary in <em>Fī Riyāḍ al-Tafsīr</em> belongs to Shaykh Ibrāhīm. The compiler&apos;s
          footnotes, chiefly his sources for the hadith, stand apart from it, under Sources and notes
          beside the lesson where they are given. The reading text carries Shaykh Ibrāhīm&apos;s words
          alone.
        </p>
        <p className="mb-3">
          On individual verse pages, commentaries by his students appear separately beneath his own
          commentary and are attributed to their authors. Where a student reports Shaykh Ibrāhīm&apos;s
          teaching, the passage is identified as a report of his words.
        </p>

        </Fold>
        <Fold group="conventions" summary={<span className="font-english text-gold text-lg font-semibold">Translation and Summary</span>}>
        <p className="mb-3">
          The English translation of <em>Fī Riyāḍ al-Tafsīr</em> is by Amadu Kunateh
          {translatedCount > 0 && translatedFirst !== null && translatedLast !== null && (
            <> and currently covers Lessons {translatedFirst}–{translatedLast}</>
          )}.
        </p>
        <p className="mb-3">
          Passages from Shaykh Ibrāhīm&apos;s other works appear in Arabic, with an English translation
          where one has been made. The short account at the head of each topic page is the
          editor&apos;s; the passages beneath it are Shaykh Ibrāhīm&apos;s words.
        </p>
        <p className="mb-3">
          These translation choices recur throughout the edition:
        </p>
        <ul className="mb-3 list-disc pl-6 space-y-1.5">
          <li>Basmala: &ldquo;By Allah&apos;s Name: The Entirely Merciful, The Especially Merciful.&rdquo; This
            keeps the distinction between al-Raḥmān and al-Raḥīm that Shaykh Ibrāhīm develops in his
            commentary.</li>
          <li><em>ʿAbd</em>: &ldquo;slave.&rdquo;</li>
          <li><em>Al-Ḥamdu li-Llāh</em> stays in Arabic, glossed &ldquo;The Praise is for Allah.&rdquo;</li>
          <li>Allah stays &ldquo;Allah&rdquo; in English, because Shaykh Ibrāhīm holds that Allah is a
            personal name.</li>
          <li><em>Maʿrifa</em>: &ldquo;recognition&rdquo;; <em>al-ʿārif</em>: &ldquo;the recognizer.&rdquo;</li>
          <li><em>Walī</em>: &ldquo;Guardian&rdquo; when it names Allah, &ldquo;friend of Allah&rdquo; when it
            names His slave. Shaykh Ibrāhīm holds that the word is both active and passive: Allah takes charge
            of His slaves, and the slave who is a <em>walī</em> is one whose affairs Allah has taken in charge
            (Lesson 45, on Q. 42:28). The standing itself is <em>wilāyah</em>.</li>
          <li><em>Tajallī</em>: &ldquo;appearing,&rdquo; from the root <em>j-l-w</em>, a thing coming out into
            clear view.</li>
          <li><em>Dhāt</em>: &ldquo;Entity.&rdquo; &ldquo;Essential&rdquo; is kept for the logicians&rsquo; sense, what
            belongs to a thing by its very nature, as against its accidents.</li>
          <li><em>Al-Ḥaqq</em> and <em>ḥaqīqa</em>: &ldquo;the True&rdquo; and &ldquo;truth,&rdquo; from the root
            <em>ḥ-q-q</em>, a thing firm and sound, and fitting exactly, as the foot of a door fits its socket.</li>
          <li><em>Fayḍ</em>, <em>fayḍa</em>: &ldquo;overflowing,&rdquo; from the root <em>f-y-ḍ</em>, water that
            fills until it runs over the bank.</li>
          <li><em>Fanāʾ</em> and <em>baqāʾ</em>: &ldquo;passing away&rdquo; and &ldquo;remaining.&rdquo; <em>Baqāʾ</em>
            is a thing staying as it first was.</li>
          <li><em>Taqwā</em>: &ldquo;wariness,&rdquo; from the root <em>w-q-y</em>, to guard a thing from what
            harms it.</li>
        </ul>

        </Fold>
        <Fold group="conventions" summary={<span className="font-english text-gold text-lg font-semibold">Transliteration</span>}>
        <p className="mb-3">
          Transliteration follows the system and word list of the <em>International Journal of Middle East
          Studies</em> (IJMES). 
          In the English, the honorific ﷺ follows the Prophet&apos;s name wherever the Arabic gives a
          blessing on him.
        </p>

        </Fold>
        <Fold group="conventions" summary={<span className="font-english text-gold text-lg font-semibold">Qurʾānic References</span>}>
        <p className="mb-3">
          Qurʾānic references appear in the form Q. sūra:āya; for example, Q. 2:255 is Sūrat al-Baqara,
          verse 255. Within the Arabic commentary, small numbers identify the verses being quoted. On verse
          pages the English of the Qurʾān is M. M. Pickthall&apos;s unless a rendering by Amadu Kunateh is
          given. Each is named where it appears, so the translation of the Qurʾān stays distinct from the
          translation of Shaykh Ibrāhīm&apos;s commentary.
        </p>

        </Fold>
        <Fold group="conventions" summary={<span className="font-english text-gold text-lg font-semibold">Bibliographical References</span>}>
        <p className="mb-3">
          References to <em>Fī Riyāḍ al-Tafsīr</em> give the date, lesson, volume and page of the revised
          ten-volume edition. References to other works give the title, date, edition and page wherever
          this information is available.
        </p>

        </Fold>
      </div>

      <div className="mt-12 pt-6 border-t border-gold/15 text-center">
        <Link href="/lesson/1"
          className="tap font-english text-sm text-bg bg-gold hover:bg-gold-light px-5 rounded-lg font-semibold transition-all">
          Begin Reading → Lesson One
        </Link>
      </div>
    </main>
  );
}
