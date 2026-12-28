import { BILINGUAL_ALIGNMENT } from './bilingualAlignment';
import { fixQuranOcr } from './textInject';
import { verseOffset } from './verseInParagraph';

// The whole of what he says on an āya, for the verse page.
//
// Arabic and English are cut from the same aligned blocks at the same places,
// so the English under an Arabic paragraph is always the English of that
// paragraph. (Until 28 Dec 2026 each side was cut to 900 characters on its own
// terms, and the two could open at different sentences: Q 2:255.)

export interface PassagePair { ar: string; en: string | null }
export interface VersePassage { pairs: PassagePair[]; firstPara: number }

/** Paragraphs between two that treat the āya, read through rather than skipped. */
const MAX_GAP = 3;
/** Past this length a block may be opened where he reaches the āya. */
const LONG_BLOCK = 3500;

const CLOSED = /[.!?؟:»"”’)\]…⟩]\s*(\[\d+\])?\s*$/;
// The point in "(Q. 2:60)" closes nothing.
const FIRST_SENTENCE = /(?<!\((?:Q|cf|p|vol))[.!?؟:](?:\[\d+\])?(?=\s|$)/;

function firstSentence(t: string, max: number): string | null {
  const m = t.slice(0, max + 1).match(FIRST_SENTENCE);
  return m && m.index !== undefined ? t.slice(0, m.index + m[0].length) : null;
}

/**
 * A word or two carried over a page break ("أي | الكبير." / "that is, | the
 * Great."). Longer clauses are left alone: the translator's sentences do not
 * always close where the Arabic does, and a wrong cut would unpair the two.
 */
function sameClause(ar: string | null, en: string | null): boolean {
  return Boolean(ar && en && ar.length <= 30 && en.length <= 70 && en.length >= ar.length * 0.8);
}

const bare = (s: string) => s.normalize('NFC')
  .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, '')
  .replace(/[آأإٱ]/g, 'ا').replace(/[^ء-ي]/g, '');

/**
 * In a long block running over several āyāt, the point in each language where
 * he takes up this one. Null unless both sides are sure: the Arabic stands on
 * the āya's own opening words, the English on the first « after the citation
 * before this āya's, and the two fall at the same depth in the block.
 */
function openLong(ar: string, en: string, surah: number, ayah: number, ayaAr?: string): PassagePair | null {
  if (!ayaAr) return null;
  const opening = ayaAr.replace(/۞/g, '').split(/\s+/).filter(w => bare(w)).slice(0, 4);
  let at = verseOffset(ar, opening.join(' '));
  if (at < 1000) return null;
  const got = ar.slice(at, at + 80).split(/\s+/).map(bare).filter(Boolean);
  if (got[0] !== bare(opening[0]) || (opening[1] && got[1] !== bare(opening[1]))) return null;
  if (/[({«"]/.test(ar[at - 1])) at--;
  const cites = Array.from(en.matchAll(/\(Q\.? ?(\d+):(\d+)(?:[–-](\d+))?\)/g));
  const i = cites.findIndex(c => Number(c[1]) === surah && Number(c[2]) === ayah);
  if (i < 1) return null;
  // Nothing uncited may stand between: the āya before this one is cited last.
  const before = cites.slice(0, i).filter(c => Number(c[1]) === surah).pop();
  if (!before || Number(before[3] ?? before[2]) !== ayah - 1) return null;
  const q = en.indexOf('«', cites[i - 1].index!);
  if (q < 0 || q > cites[i].index!) return null;
  // A lemma opening in lower case may be the middle of an āya.
  if (!/^«\s*[^a-z]/.test(en.slice(q, q + 4))) return null;
  if (Math.abs(at / ar.length - q / en.length) > 0.02) return null;
  return { ar: `… ${ar.slice(at)}`, en: `… ${en.slice(q)}` };
}

/**
 * A paragraph opening on the last words of another āya, quoted in the paragraph
 * before ("مشربهم." / "«their drinking place» (Q. 2:60)."). Dropped from both.
 */
function strayOpening(t: { ar: string; en: string }, surah: number, ayah: number) {
  const e = t.en.match(/^«[^»]{1,60}»\s*\(Q\.? ?(\d+):(\d+)\)\.\s+/);
  const a = t.ar.match(/^[^.()«»"]{2,30}\.\s+/);
  if (!e || !a || (Number(e[1]) === surah && Number(e[2]) === ayah)) return null;
  return { ar: t.ar.slice(a[0].length), en: t.en.slice(e[0].length) };
}

/**
 * Passages for one lesson, from the paragraphs in which he treats the āya.
 * Paragraphs a step or two apart are one reading and come back as one passage.
 */
export function versePassages(
  lessonId: number, paraIndices: number[], arParas: string[], enParas: string[],
  surah: number, ayah: number, ayaAr?: string,
): VersePassage[] {
  const blocks = (enParas.length ? BILINGUAL_ALIGNMENT[lessonId]?.blocks : undefined)
    ?? arParas.map((_, i) => ({ arabicIndices: [i], englishIndices: [] as number[] }));
  const at = (p: number) => blocks.findIndex(b => b.arabicIndices.includes(p));
  const found = Array.from(new Set(paraIndices.map(at).filter(i => i >= 0))).sort((a, b) => a - b);
  // A neighbour whose English cites the āya belongs to the reading, though the
  // matcher did not list it.
  const cites = (i: number) => blocks[i]?.englishIndices.some(n =>
    Array.from((enParas[n] ?? '').matchAll(/\(Q\.? ?(\d+):(\d+)(?:[–-](\d+))?\)/g))
      .some(c => Number(c[1]) === surah && ayah >= Number(c[2]) && ayah <= Number(c[3] ?? c[2])));
  for (const i of [...found]) {
    for (const step of [-1, 1]) {
      for (let k = i + step; k >= 0 && cites(k) && !found.includes(k); k += step) found.push(k);
    }
  }
  found.sort((a, b) => a - b);
  const runs: number[][] = [];
  for (const b of found) {
    const run = runs[runs.length - 1];
    if (run && b - run[run.length - 1] <= MAX_GAP) {
      for (let i = run[run.length - 1] + 1; i <= b; i++) run.push(i);
    } else runs.push([b]);
  }
  const text = (i: number): { ar: string; en: string } => ({
    ar: blocks[i].arabicIndices.map(n => arParas[n]).filter(Boolean).join('\n').trim(),
    en: blocks[i].englishIndices.map(n => enParas[n]).filter(Boolean).join(' ').trim(),
  });
  const open = (t: { ar: string; en: string }) => !CLOSED.test(t.ar) && !(t.en && CLOSED.test(t.en));

  return runs.map(run => {
    const pairs = run.map(text);
    const first = pairs[0], last = pairs[pairs.length - 1];
    const long = first.ar.length > LONG_BLOCK ? openLong(first.ar, first.en, surah, ayah, ayaAr) : null;
    if (long) {
      pairs[0] = { ar: long.ar, en: long.en ?? '' };
    } else if (strayOpening(first, surah, ayah)) {
      pairs[0] = strayOpening(first, surah, ayah)!;
    } else if (run[0] > 0 && open(text(run[0] - 1))) {
      // The printed page broke mid-sentence: leave out the tail of the
      // sentence before, on both sides or on neither.
      const a = firstSentence(first.ar, 30), e = firstSentence(first.en, 70);
      if (sameClause(a, e) && first.ar.length > a!.length + 40) {
        pairs[0] = { ar: first.ar.slice(a!.length).trim(), en: first.en.slice(e!.length).trim() };
      } else pairs[0] = { ar: `… ${first.ar}`, en: first.en && `… ${first.en}` };
    }
    const next = run[run.length - 1] + 1;
    if (next < blocks.length && open(last)) {
      const n = text(next);
      const a = firstSentence(n.ar, 30), e = firstSentence(n.en, 70);
      const l = pairs[pairs.length - 1];
      pairs[pairs.length - 1] = sameClause(a, e)
        ? { ar: `${l.ar} ${a}`, en: `${l.en} ${e}` }
        : { ar: `${l.ar} …`, en: l.en && `${l.en} …` };
    }
    return {
      firstPara: blocks[run[0]].arabicIndices[0],
      pairs: pairs.map(p => ({ ar: fixQuranOcr(p.ar), en: p.en || null })),
    };
  });
}
