// The cross-corpus verse index.
//
// The reader that /lesson/[id] and /surah/[id] serve is keyed on the LESSON:
// one work (Fī Riyāḍ al-Tafsīr), one printed edition, one address scheme.
// That is one projection of a more general relation. Shaykh Ibrāhīm commented
// on Qurʾānic verses in at least four distinct bodies of material -- the
// 1383/1964 Arabic Ramaḍān sessions behind Fī Riyāḍ, the 1375/1956 Shaʿbān
// sessions behind al-Ḥikam al-quṭbiyya, sixty-two cassettes of Wolof exegesis
// recorded 1950-1960, and the proof-textual use running through Kāshif
// al-ilbās, the fatāwā and the dawāwīn -- and no printed edition can put them
// on one page, because they were compiled by different people in different
// countries and have never been bound together.
//
// Four entities, and the middle one is the one the old data lacked:
//
//   work     a bibliographic unit
//   witness  a specific instantiation of it -- a print edition, a cassette
//            set, a manuscript. Fī Riyāḍ has three (the 1964 recordings, Tunis
//            2010 in six volumes, Tunis 2022 in ten). Their pagination does
//            not agree, which is why every published page citation for this
//            text fails against the edition this site follows.
//   locus    a passage inside a witness, addressed in that witness's own
//            scheme (volume-page, lesson-paragraph, cassette-timecode).
//   link     locus -> āya, carrying WHAT KIND of act it is and HOW WELL
//            attested the attribution is.
//
// The act typing is not decoration. A tawassul acrostic on Q 40:44, a
// proof-text in Kāshif, and five pages of exegesis in Fī Riyāḍ are three
// different things, and a page that stacked them under one heading would tell
// the reader something false.
//
// PAYLOAD: corpus.json is ~43 KB and is imported at module scope, so it is
// bundled wherever this module is imported. Keep it on the server -- pass
// only the narrow view types below into client components. See
// src/lib/volumes.ts for why this matters on this site.

import corpusRaw from '@/data/corpus.json';
import { publicEnglish, publicNote, isSummaryNote } from '@/lib/publicEnglish';
import { isShownLink } from '@/lib/scholarlyActs';
import lessonRangesRaw from '@/data/lessonRanges.json';
import termsRaw from '@/data/terms.json';
import { VERSE_INDEX } from '@/lib/verseIndex';

/** What Niasse is DOING with the verse at this locus. Never optional. */
export type ExegeticalAct =
  | 'tafsir'     // sustained interpretation of the verse as a verse
  | 'gloss'      // a single interpretive equivalence, often inherited
  | 'prooftext'  // the verse warrants a claim argued from other authorities
  | 'juristic'   // the verse is the dalīl of a ruling
  | 'poetic'     // the verse as structure -- acrostic, tawassul, ḥurūf
  | 'application' // the verse brought to bear on a person, an event or a rite
  | 'allusion'  // its words or images woven into his own sentence, unannounced
  | 'formula'   // a verse built into a fixed form -- ḥamdala, istirjāʿ, colophon
  | 'lemma';     // quoted only as a heading or recitation cue

/**
 * How well attested the attribution is.
 *  curated  -- a human verified this link against the text
 *  auto     -- produced by scripts/match-verses.js, never individually checked
 *  reported -- asserted by a catalogue or a secondary source, not checked
 *              against the text at all
 */
export type Confidence = 'curated' | 'auto' | 'reported' | 'transcribed';

/**
 * Who is speaking at a locus outside Fī Riyāḍ. The dossiers grade each passage
 * this way, and a letter in his own hand is not the same evidence as a saying
 * a disciple remembered forty years later.
 *  own        -- his own text: autograph, copied from his hand, or dictated and confirmed
 *  on-behalf  -- written in his name by a scribe (usually ʿAlī Cissé)
 *  reported   -- a saying of his remembered by a named witness, or paraphrased by an editor
 *  uncertain  -- the text gives no mark where a quoted author stops and he resumes
 */
export type Voice = 'own' | 'on-behalf' | 'reported' | 'uncertain';

/**
 * How a link was arrived at, where naming only how confident we are would
 * misdescribe it. `Confidence` grades the attribution; this names the route.
 */
export type Derivation = 'session-range' | 'unbracketed';

/**
 * Verse-boundary numbering diverges between Warsh ʿan Nāfiʿ and Ḥafṣ ʿan
 * ʿĀṣim. The site's own edition follows Warsh; the reference corpus used to
 * build the Fī Riyāḍ indices is Ḥafṣ. Corpus-wide this stops being an edge
 * case, since each witness may number differently.
 */
export type Rasm = 'warsh' | 'hafs' | 'unknown';

/**
 * What Niasse DOES to the authority he is reading with.
 *
 * `sourceFrame` records which prior commentary stands behind a locus; it says
 * nothing about what he does to it. If the claim is that he adjudicates
 * between positions -- sometimes affirming, sometimes departing, sometimes
 * extending -- then the adjudication has to be a field, or it can never be
 * shown from the data.
 *
 * This can only ever be filled in by a human reading the passage. The
 * automated matcher produces `type` and nothing else; a stance that has not
 * been read in is absent, not neutral.
 */
export type Stance =
  | 'affirms'     // takes the received position as it stands
  | 'qualifies'   // accepts it within limits he sets
  | 'rejects'     // sets it aside for another
  | 'extends'     // grants it, then carries it further
  | 'reconciles'  // holds two positions together
  | 'silent';     // draws on it without comment

/**
 * How a session or text came about. The distinction matters because the
 * delivery of tafsir was itself an act of authority in the Fayda: standing up
 * to give it unbidden is not the same speech-situation as being asked for it,
 * and neither is the same as answering a letter about one verse.
 */
export type Prompt =
  | 'unprompted'  // he began it himself
  | 'requested'   // students asked for the session
  | 'responsum'   // written answer to a question put to him
  | 'annual'      // the recurring Ramadan cycle
  | 'unknown';

/** Who produced a work, and how they stand to Shaykh Ibrahim. */
export type Relation =
  | 'self'      // Shaykh Ibrahim's own words
  | 'student'   // a member of the school commenting in his own right
  | 'compiler'  // someone transcribing or arranging his words
  | 'critic';   // an opponent

/**
 * The circumstance a body of commentary was delivered in. Attaches to a
 * witness (a whole session-set) or to a single locus.
 */
export interface Occasion {
  id: string;
  label: string;
  hijri?: string;
  gregorian?: string;
  place?: string;
  language?: string;
  prompt: Prompt;
  /** Who asked, where the request is recorded. */
  requestedBy?: string;
  audience?: string;
  note?: string;
}

export interface Work {
  id: string;
  titleAr?: string;
  titleTranslit?: string;
  titleEn?: string;
  genre?: string;
  attestation?: 'A' | 'B' | 'C' | 'D';
  byNiasse?: boolean;
  compiler?: string;
  alaNumber?: number | null;
  composed?: { hijri?: string; gregorian?: string; certainty?: string };
  exegeticalRegister?: ExegeticalAct[];
  publish?: boolean;
  /** Whose words these are. Defaults to Shaykh Ibrahim. */
  author?: string;
  relation?: Relation;
  /**
   * Some works exist only as one member of a larger publishing project and
   * cannot be cited without it. The nine mahawir of the Mawsuʿat al-athar
   * al-nathriyya forced this field: each carries its own title and its own
   * pagination beginning at 1, so a bare "vol. 2, p. 5" addresses nothing
   * until you know which mahwar is meant.
   */
  series?: string;
  seriesAr?: string;
  /** Ordinal within the series; `seriesPart` distinguishes a multi-juzʾ member. */
  seriesIndex?: number;
  seriesPart?: number;
  /** Editorial note about the work itself, not about its compiler. */
  note?: string;
}

export interface Witness {
  id: string;
  workId: string;
  medium: 'print' | 'audio' | 'manuscript' | 'lithograph' | 'digital';
  language?: string;
  year?: string;
  editor?: string;
  publisher?: string;
  place?: string;
  volumes?: number | null;
  addressScheme: string;
  isBase?: boolean;
  derivesFrom?: string | null;
  occasionId?: string;
}

export interface LocusAddress {
  volume?: number;
  page?: number;
  lesson?: number;
  paragraph?: number;
  cassette?: number;
  startMs?: number;
  endMs?: number;
  line?: number;
  raw?: string;
}

export interface Locus {
  id: string;
  witnessId: string;
  address: LocusAddress;
  textAr?: string;
  textEn?: string;
  transcriptionStatus?: 'none' | 'ocr' | 'draft' | 'verified';
  occasionId?: string;
  /**
   * A short, reader-facing note about the state of this text.
   *
   * `transcriptionStatus` grades the Arabic and says nothing about the
   * English, so a provisional translation would otherwise look identical to a
   * settled one. Keep what goes here editorial rather than procedural: the
   * reader needs to know the translation is provisional and that the
   * compiler's footnotes are absent. Internal workflow -- who still has to
   * review it, which queue it is in -- does not belong on a public page.
   */
  editorialNote?: string;
  /** Set at load: the English beside a passage from his other works is a
   *  summary of how he uses the verse, not a translation. */
  englishIsSummary?: boolean;
  /**
   * The question this passage answers.
   *
   * A fatwā is a reply, and a reply shown without its question makes the
   * reader reconstruct what was asked from the answer. `ar` is VERBATIM where
   * the printing states the question itself -- §1, §4, §6, §8, §11, §12 and
   * §20 all open with it. `editorial: true` marks the rest, where the printing
   * gives no question at that place and the English is a summary of what the
   * answer takes up, not the questioner's words.
   */
  question?: { ar?: string; en: string; editorial?: boolean };
  /**
   * Overrides the work's own attribution for this one passage.
   *
   * `Relation` sits on the WORK, which assumes a work speaks with one voice.
   * The fatāwā volumes do not: they print correspondence, so a section inside
   * a collection of Shaykh Ibrāhīm's answers can be somebody else answering
   * HIM. §8 of the tafsīr chapter is exactly that -- he signs the question,
   * ʿUthmān b. Aḥmad signs the reply -- and without this field the site
   * credited the reply to the Shaykh. Set it to the actual speaker's name and
   * the passage is treated as the school's rather than the master's.
   */
  attributedTo?: string;
  /** See Voice. Absent on the Fī Riyāḍ loci, which are one voice throughout. */
  voice?: Voice;
  /**
   * The author of a commentary he copies into his own work -- al-Rāzī's
   * Mafātīḥ in Tabṣirat al-anām, al-Bukhārī's chapter headings. These are not
   * his uses of the verse; they are evidence of what he read, and the verse
   * page shows them apart, under the name of the author speaking.
   */
  copiedFrom?: string;
}

export interface VerseLink {
  locusId: string;
  surah: number;
  ayahStart: number;
  ayahEnd?: number;
  /**
   * What the locus DOES with the āya. A list, because a passage can do more
   * than one thing at once and picking a winner would throw away the fact:
   * Fī Riyāḍ routinely glosses a lemma word-for-word and then argues from it,
   * which is `['gloss', 'prooftext']`, not a choice between them.
   *
   * ORDERED, and the order is meaning, not presentation. The first entry is
   * the act the passage is chiefly performing -- what the reader would say
   * the passage IS -- and everything that reads a single act off a link
   * (`isPrimary`, the grouping in `entriesByAct`, the one-line summary) reads
   * `acts[0]`. Never empty.
   */
  acts: ExegeticalAct[];
  confidence: Confidence;
  rasm: Rasm;
  note?: string;
  /** Only ever set by a human reader. See Stance. */
  stance?: Stance;
  /** Whom the stance is toward -- 'jalalayn', 'sawi', 'ruh-al-bayan', a name. */
  stanceToward?: string[];
  /**
   * How the link was arrived at, where `confidence` alone would overstate it.
   *
   * `session-range` -- not found in the text at all; it follows from the span
   * the session covers. `unbracketed` -- found in the text, but the printing
   * does not bracket it: a run of five words unique in the muṣḥaf identifies
   * the āya. `auto` on either would read as "the matcher found this here",
   * which is a stronger claim than the data supports.
   */
  derivation?: Derivation;
}

interface Corpus {
  works: Work[];
  witnesses: Witness[];
  loci: Locus[];
  verseLinks: VerseLink[];
  occasions?: Occasion[];
}

const corpus = corpusRaw as unknown as Corpus;

const WORKS = new Map(corpus.works.map(w => [w.id, w]));
const WITNESSES = new Map(corpus.witnesses.map(w => [w.id, w]));
const OCCASIONS = new Map((corpus.occasions ?? []).map(o => [o.id, o]));

export function getOccasion(id?: string): Occasion | undefined {
  return id ? OCCASIONS.get(id) : undefined;
}

export const STANCE_LABEL: Record<Stance, string> = {
  affirms: 'affirms', qualifies: 'qualifies', rejects: 'departs from',
  extends: 'extends', reconciles: 'reconciles', silent: 'draws on',
};

export const PROMPT_LABEL: Record<Prompt, string> = {
  unprompted: 'delivered unbidden', requested: 'held at students\u2019 request',
  responsum: 'answered in writing', annual: 'the annual Rama\u1e0d\u0101n cycle',
  unknown: '',
};

export function getWork(id: string): Work | undefined {
  return WORKS.get(id);
}
export function getWitness(id: string): Witness | undefined {
  return WITNESSES.get(id);
}

// ---------------------------------------------------------------------------
// Fī Riyāḍ loci, derived rather than duplicated
// ---------------------------------------------------------------------------
// VERSE_INDEX (src/lib/verseIndex.ts) already resolves verse -> lesson +
// paragraph for all 56 lessons: hand-curated for lessons 1-3, matcher output
// for 4-56. Rather than copy those thousands of rows into corpus.json and
// create a second source of truth that would silently drift from the matcher,
// they are lifted into loci at module load. Change the matcher and this
// follows automatically.
//
// Confidence follows the tiering documented in verseIndex.ts: lessons 1-3 were
// spot-checked by hand, 4-56 were not. rasm is 'hafs' throughout, because the
// reference corpus the matcher ran against is Ḥafṣ even though the printed
// edition this site follows is Warsh -- that mismatch is a real caveat and the
// interface says so rather than hiding it.

/**
 * Whose prose AK has read against the printing. Lessons 1-6, and only the
 * prose: he confirmed the Arabic text of those six on 19 September and said
 * plainly that he has NOT checked how their verses are rendered. Lessons 7-56
 * have had neither pass. So the transcription of everything from Lesson 7 on
 * is uncorrected OCR and has to say so.
 */
const PROSE_VERIFIED_LESSONS = new Set([1, 2, 3, 4, 5, 6]);

const DERIVED_LOCI: Locus[] = [];
const DERIVED_LINKS: VerseLink[] = [];
const SEEN_LOCUS_IDS = new Set<string>();

for (const [lessonKey, entries] of Object.entries(VERSE_INDEX)) {
  const lessonId = Number(lessonKey);
  for (const entry of entries) {
    const [sRaw, aRaw] = entry.verse.split(':');
    const surah = Number(sRaw);
    const ayah = Number(aRaw);
    if (!Number.isFinite(surah) || !Number.isFinite(ayah)) continue;

    const locusId = `firiyad-L${lessonId}-p${entry.paraIndex}`;
    if (!SEEN_LOCUS_IDS.has(locusId)) {
      SEEN_LOCUS_IDS.add(locusId);
      DERIVED_LOCI.push({
        id: locusId,
        witnessId: 'fi-riyad-site-transcription',
        address: {
          lesson: lessonId,
          paragraph: entry.paraIndex,
          raw: `Lesson ${lessonId}, ¶${entry.paraIndex + 1}`,
        },
        transcriptionStatus: PROSE_VERIFIED_LESSONS.has(lessonId) ? 'verified' : 'ocr',
      });
    }
    DERIVED_LINKS.push({
      locusId,
      surah,
      ayahStart: ayah,
      acts: ['tafsir'],
      // Every one of these is 'auto'. Lessons 1-3 used to be tagged 'curated',
      // which renders as a ● and the words "verified" with the tooltip "checked
      // against the text by a human". Nobody has done that. The index those
      // entries come from says so itself -- built by matching guillemet-quoted
      // clauses against a Ḥafṣ reference while the edition follows Warsh, and
      // "not citation-grade until spot-checked against the print edition's own
      // numbering" (src/lib/verseIndex.ts). An extra machine pass over three
      // lessons is not a human reading them.
      confidence: 'auto',
      rasm: 'hafs',
      // An entry the compiler never bracketed did not come from the matcher,
      // which reads inside brackets only. Calling it 'matched, unchecked'
      // would name the wrong instrument.
      ...(entry.editorial ? { derivation: 'unbracketed' as const } : {}),
    });
  }
}

// ---------------------------------------------------------------------------
// Session coverage: which majlis treats a given āya
// ---------------------------------------------------------------------------
// DERIVED_LOCI above resolves a verse to the PARAGRAPH that quotes it, which
// only exists where the automated matcher found the quotation -- 1,625 verses
// against the recovered full text, up from 784 when the repository still held
// only half of each lesson's Arabic.
// But the fifty-six sessions run consecutively through the whole muṣḥaf, so
// for any āya there is a session that treats it, whether or not a quotation
// was matched inside it. lessonRanges.json records each session's span, chained
// from the sessions' own verseRange fields; the chain closes with no gaps from
// 1:1 to 114:6 and sums to 6,236 āyāt, which is the Ḥafṣ total -- so the
// tiling is complete and self-consistent.
//
// This is a COVERAGE claim, not a located citation: it says the session
// commenting on this stretch is Lesson N, opening at vol. X p. Y. It is not a
// claim that a discrete comment on this one āya sits at that page. So it is
// emitted only where nothing located exists, always at `auto`, and always with
// the distinction written into the note.
//
// `exact` marks the thirty sessions whose own verseRange gives explicit
// āya numbers. The remaining twenty-six are titled by sūra only, so their
// bounds come from chaining and are reliable in the interior of a session and
// soft at its edges.

interface LessonRange {
  start: [number, number];
  end: [number, number];
  exact: boolean;
  volume: number | null;
  page: number | null;
  /** Āyāt inside the span. */
  span?: number;
  /** How many of those are actually quoted in the transcription. */
  attested?: number;
}

// JSON widens the two-element arrays to number[], so the cast goes through
// unknown rather than pretending the import already has tuple types.
const LESSON_RANGES: [number, LessonRange][] = Object.entries(
  lessonRangesRaw as unknown as Record<string, LessonRange>
)
  .map(([k, v]) => [Number(k), v] as [number, LessonRange])
  .sort((a, b) => a[0] - b[0]);

const RANGE_BY_LESSON = new Map<number, LessonRange>(LESSON_RANGES);

const RANGE_WITNESS = 'fi-riyad-tunis-2022';

function withinRange(surah: number, ayah: number, r: LessonRange): boolean {
  const afterStart =
    surah > r.start[0] || (surah === r.start[0] && ayah >= r.start[1]);
  const beforeEnd = surah < r.end[0] || (surah === r.end[0] && ayah <= r.end[1]);
  return afterStart && beforeEnd;
}

/** The session whose span contains this āya, or undefined. */
export function sessionForVerse(
  surah: number,
  ayah: number
): { lessonId: number; range: LessonRange } | undefined {
  const hit = LESSON_RANGES.find(([, r]) => withinRange(surah, ayah, r));
  return hit ? { lessonId: hit[0], range: hit[1] } : undefined;
}

const COVERAGE_LOCI: Locus[] = LESSON_RANGES.map(([lessonId, r]) => ({
  id: `firiyad-session-${lessonId}`,
  witnessId: RANGE_WITNESS,
  address: {
    lesson: lessonId,
    volume: r.volume ?? undefined,
    page: r.page ?? undefined,
    raw:
      r.volume != null && r.page != null
        ? `Lesson ${lessonId} — vol. ${r.volume}, p. ${r.page}`
        : `Lesson ${lessonId}`,
  },
  transcriptionStatus: 'none',
}));

// Outside Fī Riyāḍ, English shows only once AK has verified it (see
// src/lib/publicEnglish.ts); until then the passage is Arabic only.
const PUBLIC_LOCI: Locus[] = corpus.loci.map(l => {
  const en = publicEnglish(l.id, WITNESSES.get(l.witnessId)?.workId, l.textEn);
  const note = publicNote(l.editorialNote, Boolean(en));
  const englishIsSummary = Boolean(en) && en === l.textEn && isSummaryNote(l.editorialNote);
  return en === l.textEn && note === l.editorialNote && !englishIsSummary
    ? l : { ...l, textEn: en, editorialNote: note, englishIsSummary };
});

const ALL_LOCI = new Map<string, Locus>(
  PUBLIC_LOCI
    .concat(DERIVED_LOCI)
    .concat(COVERAGE_LOCI)
    .map(l => [l.id, l] as [string, Locus])
);

export function getLocus(id: string): Locus | undefined {
  return ALL_LOCI.get(id);
}

// ---------------------------------------------------------------------------
// The reverse index: āya -> links
// ---------------------------------------------------------------------------
// A link may span a range (ayahStart..ayahEnd), so every verse in the range is
// indexed. Built once at module load.

const BY_VERSE = new Map<string, VerseLink[]>();

function keyOf(surah: number, ayah: number) {
  return `${surah}:${ayah}`;
}

/**
 * The hand-entered verse links — everything EXCEPT the Fī Riyāḍ loci this module
 * derives from VERSE_INDEX. /verse counts distinct āyāt across these to say how
 * far the rest of the corpus has been indexed, because a verse page headed
 * "across the corpus" that shows only Fī Riyāḍ reads as a claim that the other
 * works were searched and had nothing. They were not searched.
 */
// Only the uses the site shows: commentary and argument, not recitation,
// formulae or rites (src/lib/scholarlyActs.ts).
const SHOWN_LINKS: VerseLink[] = corpus.verseLinks.filter(isShownLink);

export const CORPUS_VERSE_LINKS: VerseLink[] = SHOWN_LINKS;

for (const link of SHOWN_LINKS.concat(DERIVED_LINKS)) {
  const end = link.ayahEnd ?? link.ayahStart;
  for (let a = link.ayahStart; a <= end; a++) {
    const k = keyOf(link.surah, a);
    const bucket = BY_VERSE.get(k);
    if (bucket) bucket.push(link);
    else BY_VERSE.set(k, [link]);
  }
}

export function getVerseLinks(surah: number, ayah: number): VerseLink[] {
  return BY_VERSE.get(keyOf(surah, ayah)) ?? [];
}

/** Every āya that has at least one link, as `${surah}:${ayah}` keys. */
export function indexedVerses(): string[] {
  return Array.from(BY_VERSE.keys());
}

/**
 * Āyāt with at least one link from a work OTHER than the Fī Riyāḍ
 * transcription -- i.e. the cross-corpus ones, which are the whole point of
 * this route and the only ones worth prerendering. Everything else renders on
 * demand.
 */
export function crossCorpusVerses(): { surah: number; ayah: number }[] {
  const out: { surah: number; ayah: number }[] = [];
  Array.from(BY_VERSE.entries()).forEach(([k, links]: [string, VerseLink[]]) => {
    const hasOther = links.some((l: VerseLink) => {
      const locus = ALL_LOCI.get(l.locusId);
      return Boolean(locus) && locus!.witnessId !== 'fi-riyad-site-transcription';
    });
    if (!hasOther) return;
    const parts = k.split(':').map(Number);
    out.push({ surah: parts[0], ayah: parts[1] });
  });
  return out.sort((x, y) => x.surah - y.surah || x.ayah - y.ayah);
}

// ---------------------------------------------------------------------------
// The view model
// ---------------------------------------------------------------------------

/** A locus resolved with its witness, work and link, ready to render. */
export interface VerseEntry {
  link: VerseLink;
  locus: Locus;
  witness: Witness;
  work: Work;
  occasion?: Occasion;
  /** False when the words are a student's rather than Shaykh Ibrahim's. */
  isNiasse: boolean;
  /** True when he is copying another author's commentary. See Locus.copiedFrom. */
  isCopied: boolean;
  /** Sort key: Gregorian year of composition, or +Infinity if undatable. */
  year: number;
  /** Human-readable date for display. */
  dateLabel: string;
  /**
   * Whether there is anything to READ here. False for loci we know exist but
   * have not ingested, and for material that has never been located at all.
   * The interface lists these rather than hiding them: a silent gap reads as
   * "he never said anything here", which would be false.
   */
  hasText: boolean;
}

/**
 * Display order of the acts. Exegesis first, because a reader arriving at a
 * verse page wants the commentary on the verse before the uses of it.
 */
export const ACT_ORDER: ExegeticalAct[] = [
  'tafsir',
  'gloss',
  'prooftext',
  'juristic',
  'application',
  'allusion',
  'poetic',
  'formula',
  'lemma',
];

export const ACT_LABEL: Record<ExegeticalAct, string> = {
  tafsir: 'tafsīr',
  gloss: 'gloss',
  prooftext: 'proof-text',
  juristic: 'juristic',
  poetic: 'poetic',
  application: 'application',
  allusion: 'allusion',
  formula: 'formula',
  lemma: 'lemma',
};

export const ACT_HEADING: Record<ExegeticalAct, string> = {
  tafsir: 'Shaykh Ibrāhīm’s commentary',
  gloss: 'Glossed in passing',
  prooftext: 'Where he quotes it',
  juristic: 'As legal proof',
  application: 'Where he applies it',
  allusion: 'Where he alludes to it',
  poetic: 'In his poetry',
  formula: 'As a set formula',
  lemma: 'Quoted as a heading',
};

/** The same headings as rubrics, in the red of the manuscript page. */
export const ACT_HEADING_AR: Record<ExegeticalAct, string> = {
  tafsir: 'قال الشيخ',
  gloss: 'شرح لفظ',
  prooftext: 'استشهاد',
  juristic: 'حكم',
  application: 'تنزيل',
  allusion: 'إشارة',
  poetic: 'في شعره',
  formula: 'صيغة',
  lemma: 'عنوان',
};

export const ACT_BLURB: Record<ExegeticalAct, string> = {
  tafsir:
    'Sustained interpretation of the verse as a verse — lemma, gloss, expansion.',
  gloss:
    'A single interpretive equivalence, often a received one, rather than commentary proper.',
  prooftext:
    'Here the verse warrants a claim argued from other authorities. It is not the object of commentary.',
  juristic: 'The verse standing as the dalīl of a legal ruling.',
  poetic:
    'The verse as structure — acrostic, tawassul, or the letters themselves — not as an object of interpretation.',
  lemma: 'Quoted as a heading or a recitation cue, without comment.',
  application:
    'He brings the verse to bear on a person, an event or a rite — a bereavement, a licence, a ruqya.',
  allusion:
    'Its words or images are woven into his own sentence without being announced as a quotation.',
  formula:
    'The verse built into a fixed form: the ḥamdala of a letter, the istirjāʿ, a colophon.',
};

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  curated: 'verified',
  auto: 'matched, unchecked',
  reported: 'reported',
  transcribed: 'read from the page, unchecked',
};

export const VOICE_NOTE: Record<Voice, string> = {
  own: 'His own text — autograph, copied from his hand, or dictated and confirmed by him.',
  'on-behalf': 'Written in his name by a scribe, usually ʿAlī Cissé.',
  reported: 'A saying of his remembered by a named witness, or paraphrased by an editor.',
  uncertain: 'The printing gives no mark where the quoted author stops; this may be his voice or the source he is copying.',
};

export const VOICE_LABEL: Record<Voice, string> = {
  own: 'his own text',
  'on-behalf': 'written on his behalf',
  reported: 'reported of him',
  uncertain: 'speaker uncertain',
};

export const DERIVATION_LABEL: Record<Derivation, string> = {
  'session-range': 'session coverage',
  unbracketed: 'unbracketed quotation',
};

export const DERIVATION_NOTE: Record<Derivation, string> = {
  // No "Lesson N" here. The card that carries this derivation always supplies
  // its own note with the session named, and this map is what anyone reading it
  // by key would print instead -- placeholder and all.
  'session-range':
    'Not found in the text. One session runs through this stretch of the muṣḥaf and reaches ' +
    'this āya in sequence; where on its pages has not been located.',
  // What the matcher actually does, which is not what this said. It said five
  // consecutive words falling inside the āya; the floor is three, 45 of the 159
  // prose rows sit exactly there, the run is credited to every āya lying inside
  // IT rather than the other way round, and a run matched through the fold does
  // not occur in the printed āya at all. See attestsOfPiece in
  // scripts/match-verses.js.
  unbracketed:
    'The printing brackets no quotation here. A run of consecutive words in this paragraph ' +
    '— three at the shortest — occurs in one place in the muṣḥaf and nowhere else, and every ' +
    'āya lying inside that run is credited, so a run crossing a boundary attests both. ' +
    'Matching folds together the letter shapes the scan confuses, so the words need not stand ' +
    'in the āya exactly as printed.',
};

export const CONFIDENCE_NOTE: Record<Confidence, string> = {
  curated: 'This attribution was checked against the text by a human.',
  auto:
    'Produced by the automated citation matcher and never individually checked. A paragraph can cover more than one verse.',
  reported:
    'Asserted by a catalogue or by secondary scholarship, and not verified against the text.',
  transcribed:
    'Transcribed from the page image for the dossier of this work and identified verse by verse; not yet checked by the editor.',
};

/**
 * When Shaykh Ibrāhīm's own words in a work were set down, for ordering his
 * uses of a verse in time. Only an attested date counts. A later compilation
 * (a biography or anthology printed decades on) carries the book's date, not
 * the date of the words it quotes, so it counts as undated -- except the
 * recorded tafsīr sessions, whose date is the sessions'.
 */
export function wordsDate(work: Work): { year: number; label: string } | null {
  const c = work.composed;
  if (!c || c.certainty !== 'attested' || !c.gregorian) return null;
  if (work.relation === 'compiler' && work.genre !== 'tafsir') return null;
  const m = c.gregorian.match(/\d{4}/);
  if (!m) return null;
  const label = (c.hijri ? `${c.hijri} / ${c.gregorian}` : c.gregorian).replace(/(\d)-(\d)/g, '$1–$2');
  // A range sorts just after a single year it starts in (1951 before 1951–52).
  return { year: Number(m[0]) + (/\d[–-]\d/.test(c.gregorian) ? 0.5 : 0), label };
}

/** Best-effort Gregorian year for ordering. Undatable sorts last. */
function yearOf(work: Work): number {
  const g = work.composed?.gregorian;
  if (!g) return Number.POSITIVE_INFINITY;
  const m = g.match(/\d{4}/);
  return m ? Number(m[0]) : Number.POSITIVE_INFINITY;
}

function dateLabelOf(work: Work, witness: Witness): string {
  const c = work.composed;
  if (c?.hijri && c?.gregorian) return `${c.hijri} / ${c.gregorian}`;
  if (c?.gregorian) return c.gregorian;
  if (c?.hijri) return c.hijri;
  if (witness.year) return witness.year;
  return 'undated';
}

/**
 * Where a session quotes an āya it does not otherwise treat, and what to call it.
 *
 * The fifty-six sessions tile the muṣḥaf and each expounds its own stretch, so a
 * locus inside the session that reaches the āya in sequence really is sustained
 * commentary on it. A locus anywhere else is not. Niasse reaches across the
 * muṣḥaf constantly -- a cross-reference, a grammatical foil, an āya counted
 * out to make a point about a different one -- and the index now records every
 * such quotation wherever it falls. All 4,656 derived rows claimed `tafsir`,
 * so 544 of them printed under "Exegesis of the verse -- Sustained
 * interpretation of the verse as a verse", with the gold rail, over a passage
 * expounding something else.
 *
 * `prooftext` is the term for it: its heading, "The verse used, not
 * interpreted", is true of every one of those 544, and it is the only act in
 * the vocabulary that says the āya is not the object of the commentary. The
 * grading is by session, not by whether the compiler bracketed the quotation --
 * 70 of the 544 are bracketed citations that simply fall outside their lesson's
 * span, and they misdescribe the passage exactly as the unbracketed ones do.
 *
 * Only derived rows are graded. The hand-entered links carry acts a reader set
 * deliberately and are left alone.
 */
function crossSessionNote(lessonId: number): string {
  const r = RANGE_BY_LESSON.get(lessonId);
  if (!r) return '';
  const bounds = `${fmt(r.start)}–${fmt(r.end)}`;
  const span = r.exact
    ? `Lesson ${lessonId} runs ${bounds}.`
    : `Lesson ${lessonId} is titled by sūra rather than by āya, and its bounds (${bounds}) are ` +
      'inferred from where the neighbouring sessions begin, so they are soft at the edges.';
  return `${span} This āya falls outside it. He quotes it here inside the commentary on ` +
    'another verse, which is why it is not filed as exegesis of this one.';
}

/** Resolve every link on a verse into a renderable entry. */
export function getVerseEntries(surah: number, ayah: number): VerseEntry[] {
  const out: VerseEntry[] = [];
  const session = sessionForVerse(surah, ayah);

  for (const rawLink of getVerseLinks(surah, ayah)) {
    const locus = getLocus(rawLink.locusId);
    if (!locus) continue;
    const witness = getWitness(locus.witnessId);
    if (!witness) continue;
    const work = getWork(witness.workId);
    if (!work) continue;

    // See crossSessionNote. A copy, never a mutation: these link objects are
    // module-level and shared, and a request path must not write to them.
    const crossSession =
      witness.id === 'fi-riyad-site-transcription' &&
      locus.address.lesson !== undefined &&
      session !== undefined &&
      locus.address.lesson !== session.lessonId;
    const link: VerseLink = crossSession
      ? { ...rawLink, acts: ['prooftext'], note: rawLink.note ?? crossSessionNote(locus.address.lesson as number) }
      : rawLink;

    out.push({
      link,
      locus,
      witness,
      work,
      occasion: getOccasion(locus.occasionId ?? witness.occasionId),
      // A locus-level attribution beats the work's, because a collection of
      // his answers can print somebody else's reply to him. See attributedTo.
      isNiasse: !locus.attributedTo && !locus.copiedFrom && ((work.relation ?? 'self') !== 'student' || locus.voice === 'reported'),
      isCopied: Boolean(locus.copiedFrom),
      year: yearOf(work),
      dateLabel: dateLabelOf(work, witness),
      hasText: Boolean(locus.textAr || locus.textEn) ||
        witness.id === 'fi-riyad-site-transcription',
    });
  }

  // Session coverage, wherever the āya's OWN session is not already standing
  // on the page.
  //
  // The test used to be whether any Fī Riyāḍ locus had been found at all, on the
  // reasoning that coverage alongside a matched paragraph says the same thing
  // twice and less precisely. That holds only while every located paragraph
  // sits in the session the sequence reaches the āya in. It no longer does.
  // The index now admits a quotation wherever it falls, and Niasse quotes
  // across the muṣḥaf constantly -- a cross-reference in a later majlis, a
  // grammatical example, an āya counted out to make a point about another.
  // For 105 āyāt every located row names some other session.
  //
  // Suppressing coverage on the strength of one of those trades a true and
  // modest claim -- Lesson N runs through this stretch, opening at vol. X
  // p. Y -- for a paragraph in a different majlis, and the reader loses the
  // only answer the page had to "where does he reach this verse". Q 1:5
  // resolved to nothing in Lesson 1; Q 2:1 resolved to the session on
  // al-Ikhlāṣ and nothing else.
  //
  // So a locus outside the āya's own session is supplementary. It stays on the
  // page, and the coverage card stays with it.
  const coveredHere = out.some(
    e => e.work.id === 'fi-riyad' && e.locus.address.lesson === session?.lessonId
  );
  if (!coveredHere) {
    const locus = session && getLocus(`firiyad-session-${session.lessonId}`);
    const witness = locus && getWitness(locus.witnessId);
    const work = witness && getWork(witness.workId);
    if (session && locus && witness && work) {
      const { lessonId, range } = session;
      out.push({
        link: {
          locusId: locus.id,
          surah,
          ayahStart: ayah,
          acts: ['tafsir'],
          confidence: 'auto',
          derivation: 'session-range',
          rasm: 'hafs',
          note: coverageNote(lessonId, range),
        },
        locus,
        witness,
        work,
        occasion: getOccasion(locus.occasionId ?? witness.occasionId),
        isNiasse: true,
        isCopied: false,
        year: yearOf(work),
        dateLabel: dateLabelOf(work, witness),
        hasText: false,
      });
    }
  }
  return out;
}

function fmt(v: [number, number]): string {
  return `Q. ${v[0]}:${v[1]}`;
}

/**
 * The wording here was wrong in the first cut and the correction matters.
 *
 * It said Lesson N "is the session that treats this āya", which reads as a
 * claim that a comment on this verse exists at that page. The sessions do tile
 * the muṣḥaf, but they do not comment on every āya they pass over: across the
 * corpus 3,146 of the 6,236 āyāt inside the session spans are quoted somewhere
 * in the transcription, and that count is generous (it includes the fuzzy match
 * tier, which is excluded from everything else public-facing, and every
 * candidate of an ambiguous one).
 *
 * The distribution is the real finding. Lesson 2 quotes all twenty āyāt in its
 * span; Lesson 43 quotes 85 of 228. The 1383/1964 cycle runs the whole Qurʾān
 * in fifty-six majālis, so it is close to verse-by-verse through al-Baqara and
 * increasingly selective thereafter.
 *
 * Every figure here is only as good as the text it was counted from, and that
 * text moved. The first cut of this note read 1,228 of 6,236, and Lesson 43 at
 * 25 of 345, because the repository then held only about half of each lesson's
 * Arabic; the August 2026 recovery roughly doubled it and the counts doubled
 * with it. Q 36:39 was the example this comment used to cite as a verse Niasse
 * never reaches. He does: Lesson 42 ¶69 quotes it and glosses كالعرجون القديم.
 * Anything derived from lessonRanges.json must be rebuilt whenever the lesson
 * JSON changes -- node scripts/match-verses.js, then
 * python3 scripts/build-lesson-ranges.py, then node scripts/build-verse-citations.js.
 */
function coverageNote(lessonId: number, r: LessonRange): string {
  // Plain words for the reader. The counting that used to fill this note
  // (how many āyāt of the span are quoted, how soft the bounds are) lives in
  // lessonRanges.json and the comments above; a student needs only where to read.
  return `This verse falls in Lesson ${lessonId} (${fmt(r.start)} to ${fmt(r.end)}). ` +
    'He does not always stop on every verse; read the lesson from where it opens.';
}

/** Split Shaykh Ibrahim's own loci from the school's. */
export function splitBySpeaker(entries: VerseEntry[]) {
  return {
    niasse: entries.filter(e => e.isNiasse),
    school: entries.filter(e => !e.isNiasse && !e.isCopied),
    copied: entries.filter(e => e.isCopied),
  };
}

/** Entries grouped by act, in ACT_ORDER, each group ordered oldest first. */
export function groupByAct(
  entries: VerseEntry[]
): { act: ExegeticalAct; entries: VerseEntry[] }[] {
  return ACT_ORDER.map(act => ({
    act,
    entries: entries
      .filter(e => e.link.acts[0] === act)
      .sort((a, b) => a.year - b.year),
  })).filter(g => g.entries.length > 0);
}

/** One mark per work on the career timeline, oldest first. */
export interface TimelineMark {
  workId: string;
  label: string;
  year: number;
  dateLabel: string;
  hasText: boolean;
  detail: string;
}

export function timelineMarks(entries: VerseEntry[]): TimelineMark[] {
  const byWork = new Map<string, VerseEntry[]>();
  for (const e of entries) {
    const bucket = byWork.get(e.work.id);
    if (bucket) bucket.push(e);
    else byWork.set(e.work.id, [e]);
  }
  const marks: TimelineMark[] = [];
  Array.from(byWork.entries()).forEach(([workId, group]: [string, VerseEntry[]]) => {
    const first = group[0];
    if (!Number.isFinite(first.year)) return;
    const shortTitle =
      first.work.titleTranslit?.split(/\s+/).slice(0, 2).join(' ') ?? workId;
    const anyText = group.some((g: VerseEntry) => g.hasText);
    marks.push({
      workId,
      label: shortTitle,
      year: first.year,
      dateLabel: first.dateLabel,
      hasText: anyText,
      detail:
        `${first.work.titleTranslit ?? workId}, ${first.dateLabel}. ` +
        `${group.length} ${group.length === 1 ? 'locus' : 'loci'}, ` +
        `${ACT_LABEL[first.link.acts[0]]}.` +
        (anyText ? '' : ' Text not yet available.'),
    });
  });
  return marks.sort((a, b) => a.year - b.year);
}

// ---------------------------------------------------------------------------
// The term index
// ---------------------------------------------------------------------------
// The verse index answers "what did he say about this āya". It cannot answer
// "what did he mean by this word", because every act type it carries points at
// a verse. But a good deal of the fatāwā is not verse commentary at all: §10 of
// the tafsīr chapter is lexicography, defining ikhlāṣ, hayba, sayr, quṭb and
// the rest, with the verses in it hung on that frame as prooftexts. A glossary
// entry backed by the Shaykh's own definition, cited to its page and its date,
// is a stronger object than one assembled from where a word happens to occur.
//
// Same discipline as the verse links: attributed, graded, and never flattening
// whose voice it is. `quotes` exists because §12 opens by citing Muḥammad
// ʿIllīsh citing Abū Muḥammad al-Amīr -- Niasse endorsing another man's
// formulation is not Niasse defining the word, and a glossary that lost that
// distinction would be doing the very thing this apparatus exists to prevent.

export type DefinitionMode =
  | 'defines'        // gives the sense in his own words
  | 'distinguishes'  // separates it from a term it is confused with
  | 'quotes';        // adopts a formulation he attributes to someone else

export interface Term {
  slug: string;
  translit: string;
  ar: string;
  en?: string;
}

export interface TermLink {
  term: string;
  locusId: string;
  mode: DefinitionMode;
  glossEn: string;
  /** Terms it is defined against -- hayba against uns, qabḍ against basṭ. */
  against?: string[];
  /** Set on `quotes`: whose formulation this is. */
  quotedFrom?: string;
  confidence: Confidence;
}

export const DEFINITION_MODE_LABEL: Record<DefinitionMode, string> = {
  defines: 'defines',
  distinguishes: 'distinguishes',
  quotes: 'adopts another\'s wording',
};

const TERMS_RAW = termsRaw as unknown as { terms: Term[]; links: TermLink[] };
export const TERMS: Term[] = TERMS_RAW.terms;

export function getTerm(slug: string): Term | undefined {
  return TERMS.find(t => t.slug === slug);
}

export interface TermEntry extends VerseEntry {
  termLink: TermLink;
}

/** Every passage where this term is defined, oldest first. */
export function getTermEntries(slug: string): TermEntry[] {
  const out: TermEntry[] = [];
  TERMS_RAW.links.filter(l => l.term === slug).forEach(l => {
    const locus = getLocus(l.locusId);
    if (!locus) return;
    const witness = getWitness(locus.witnessId);
    if (!witness) return;
    const work = getWork(witness.workId);
    if (!work) return;
    out.push({
      termLink: l,
      link: { locusId: l.locusId, surah: 0, ayahStart: 0, acts: ['gloss'],
              confidence: l.confidence, rasm: 'unknown' },
      locus, witness, work,
      occasion: getOccasion(locus.occasionId ?? witness.occasionId),
      isCopied: Boolean(locus.copiedFrom),
      isNiasse: !locus.attributedTo && ((work.relation ?? 'self') !== 'student' || locus.voice === 'reported'),
      year: yearOf(work),
      dateLabel: dateLabelOf(work, witness),
      hasText: Boolean(locus.textAr || locus.textEn),
    });
  });
  return out.sort((a, b) => a.year - b.year);
}

/** Terms that have at least one definition, for the index page. */
export function definedTerms(): { term: Term; count: number }[] {
  return TERMS
    .map(t => ({ term: t, count: TERMS_RAW.links.filter(l => l.term === t.slug).length }))
    .filter(x => x.count > 0);
}

// ---------------------------------------------------------------------------
// By work: what each work in the corpus does with the Qurʾān
// ---------------------------------------------------------------------------
// The verse page answers "where does he use this āya". /works answers the
// other question a reader brings to a collected exegesis: "what does this book
// do with the Qurʾān". Counts are read off the hand-entered links only. Fī
// Riyāḍ's thousands of derived rows would drown every other work, and it has
// its own reader.

export interface WorkSummary {
  work: Work;
  /** Distinct āyāt in his own voice. */
  verses: number;
  /** Links in his own voice. */
  uses: number;
  /** Links to commentaries he copies into the work. */
  copied: number;
  /** Passages with Arabic on the site. */
  withText: number;
}

export function workSummaries(): WorkSummary[] {
  const witnessWork = new Map(corpus.witnesses.map(w => [w.id, w.workId]));
  const lociById = new Map(corpus.loci.map(l => [l.id, l]));
  const acc = new Map<string, { verses: Set<string>; uses: number; copied: number; text: Set<string> }>();
  for (const link of SHOWN_LINKS) {
    const locus = lociById.get(link.locusId);
    if (!locus) continue;
    const workId = witnessWork.get(locus.witnessId);
    if (!workId) continue;
    const a = acc.get(workId) ?? { verses: new Set(), uses: 0, copied: 0, text: new Set() };
    if (locus.copiedFrom) a.copied++;
    else {
      a.uses++;
      for (let v = link.ayahStart; v <= (link.ayahEnd ?? link.ayahStart); v++) a.verses.add(`${link.surah}:${v}`);
    }
    if (locus.textAr || locus.textEn) a.text.add(locus.id);
    acc.set(workId, a);
  }
  return corpus.works.map(work => {
    const a = acc.get(work.id);
    return { work, verses: a?.verses.size ?? 0, uses: a?.uses ?? 0, copied: a?.copied ?? 0, withText: a?.text.size ?? 0 };
  });
}

/** Every hand-entered link from one work, in Qurʾānic order, resolved. */
export function workEntries(workId: string): (VerseEntry & { surah: number; ayahStart: number; ayahEnd?: number })[] {
  const out: (VerseEntry & { surah: number; ayahStart: number; ayahEnd?: number })[] = [];
  for (const link of SHOWN_LINKS) {
    const locus = getLocus(link.locusId);
    if (!locus) continue;
    const witness = getWitness(locus.witnessId);
    if (!witness || witness.workId !== workId) continue;
    const work = getWork(workId)!;
    out.push({
      link, locus, witness, work,
      occasion: getOccasion(locus.occasionId ?? witness.occasionId),
      isNiasse: !locus.attributedTo && !locus.copiedFrom && ((work.relation ?? 'self') !== 'student' || locus.voice === 'reported'),
      isCopied: Boolean(locus.copiedFrom),
      year: yearOf(work),
      dateLabel: dateLabelOf(work, witness),
      hasText: Boolean(locus.textAr || locus.textEn),
      surah: link.surah, ayahStart: link.ayahStart, ayahEnd: link.ayahEnd,
    });
  }
  return out.sort((a, b) => a.surah - b.surah || a.ayahStart - b.ayahStart);
}
