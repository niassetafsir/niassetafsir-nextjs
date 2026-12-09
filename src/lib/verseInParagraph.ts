// Where in a commentary paragraph the Shaykh reaches a given āya.
//
// A paragraph of Fī Riyāḍ often runs through several āyāt, and a verse page
// that shows the first 900 characters of it can stop before the verse the
// page is about. This finds the character offset where the āya's own words
// begin, so the excerpt can open there.
//
// Matching is on normalized words, in order, tolerant of one-letter OCR slips
// and of the glosses the Shaykh puts between the words of an āya.

function norm(t: string): string {
  return t.normalize('NFC')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF]/g, '').replace(/[ۥۦ]/g, '').replace(/[\u200B-\u200F\u061C\uFEFF]/g, '')
    .replace(/[آأإٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[ےۓ]/g, 'ي').replace(/[ؤئ]/g, 'ء')
    .replace(/[^ء-ي]/g, '');
}

function close(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}

/** Character offset in `para` where the āya's words begin, or -1. */
export function verseOffset(para: string, verseAr: string | undefined): number {
  if (!verseAr) return -1;
  const w = verseAr.split(/\s+/).map(norm).filter(Boolean);
  if (!w.length) return -1;
  const toks: { t: string; at: number }[] = [];
  const re = /\S+/g;
  for (let m = re.exec(para); m; m = re.exec(para)) {
    const t = norm(m[0]);
    if (t) toks.push({ t, at: m.index });
  }
  // Longest in-order chain of the āya's words, glosses of up to six words
  // allowed between them; the chain's first word is where the āya begins.
  const best = new Map<number, { n: number; start: number }>();
  let top = { n: 0, start: -1 };
  for (let i = 0; i < toks.length; i++) {
    for (let j = 0; j < w.length; j++) {
      if (!close(toks[i].t, w[j])) continue;
      let cur = { n: 1, start: i };
      for (let di = 1; di <= 7 && i - di >= 0; di++) {
        for (let dj = 1; dj <= 2 && j - dj >= 0; dj++) {
          const p = best.get((i - di) * 4096 + (j - dj));
          if (p && p.n + 1 > cur.n) cur = { n: p.n + 1, start: p.start };
        }
      }
      best.set(i * 4096 + j, cur);
      if (cur.n > top.n) top = cur;
    }
  }
  if (top.n >= Math.min(w.length, 2) && top.start >= 0) return toks[top.start].at;
  // A short āya whose second word the OCR has spoiled: its longest word alone.
  if (w.length <= 3) {
    const longest = [...w].sort((x, y) => y.length - x.length)[0];
    if (longest.length >= 4) {
      const hit = toks.find(t => close(t.t, longest));
      if (hit) return hit.at;
    }
  }
  return -1;
}

/**
 * The paragraph from a little before the āya: back to the nearest sentence
 * mark or opening bracket within reach, otherwise a few words back.
 * Returns the paragraph unchanged when the āya is near its start.
 */
export function openAtVerse(para: string, verseAr: string | undefined, within: number): { text: string; cut: boolean } {
  const at = verseOffset(para, verseAr);
  if (at < 0 || at < within) return { text: para, cut: false };
  const head = para.slice(Math.max(0, at - 220), at);
  const m = head.match(/[\s\S]*[.!؟:]\s+/);
  let start: number;
  if (m) start = at - head.length + m[0].length;
  else {
    start = at;
    for (let k = 0; k < 6 && start > 0; k++) start = para.lastIndexOf(' ', start - 2) + 1;
  }
  start = Math.max(0, start);
  return { text: para.slice(start).trimStart(), cut: start > 0 };
}
