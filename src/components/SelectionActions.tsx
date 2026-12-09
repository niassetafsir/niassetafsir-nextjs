'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { saveAnnotation, buildAnnotationCitation } from '@/lib/annotations';

/**
 * What a reader can do with the words they have selected, in a small bar
 * above the selection (after usul.ai): copy them with their citation, share a
 * link to the passage, ask about them, save them, or report an error in them.
 * Works with a finger as with a mouse.
 */
export default function SelectionActions({ citation, reportRef, lesson }: {
  /** Citation appended to copied text. */
  citation: string;
  /** Reference prefilled in the error report. */
  reportRef: string;
  /** On a lesson page: saving to the reader's own notes. */
  lesson?: { id: number; title: string; verseRange: string };
}) {
  const [box, setBox] = useState<{ x: number; y: number } | null>(null);
  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);

  const read = useCallback(() => {
    const sel = window.getSelection();
    const t = sel?.toString().trim() ?? '';
    if (!sel || t.length < 4 || sel.rangeCount === 0) { setBox(null); return; }
    const node = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
    if (!node || !node.closest('main, .lesson-reading-page') || node.closest('input, textarea, nav, form, .sel-bar, .br-menu')) { setBox(null); return; }
    const r = sel.getRangeAt(0).getBoundingClientRect();
    setText(t);
    // The passage it came from: a lesson paragraph, or a passage card's own link.
    const block = node.closest('article');
    const anchor = block?.querySelector<HTMLElement>('[id^="ar-para-"]');
    const own = block?.querySelector<HTMLAnchorElement>('a[href*="/lesson/"]');
    const base = window.location.origin;
    if (anchor && lesson) setLink(`${base}/lesson/${lesson.id}?para=${anchor.id.replace('ar-para-', '')}`);
    else if (own) setLink(new URL(own.getAttribute('href') || '', base).toString());
    else setLink(window.location.href.split('#')[0]);
    setDone(null);
    setBox({ x: Math.min(Math.max(r.left + r.width / 2, 150), window.innerWidth - 150), y: Math.max(r.top - 52, 70) });
  }, [lesson]);

  useEffect(() => {
    const later = () => setTimeout(read, 60);
    document.addEventListener('mouseup', later);
    document.addEventListener('touchend', later);
    document.addEventListener('keyup', later);
    const hide = () => setBox(null);
    window.addEventListener('scroll', hide, { passive: true });
    return () => {
      document.removeEventListener('mouseup', later);
      document.removeEventListener('touchend', later);
      document.removeEventListener('keyup', later);
      window.removeEventListener('scroll', hide);
    };
  }, [read]);

  if (!box) return null;
  const ink = 'var(--f-paper, #F5EFE2)';
  const flash = (s: string) => { setDone(s); setTimeout(() => setBox(null), 1300); };
  const copy = async (s: string, label: string) => {
    try { await navigator.clipboard.writeText(s); flash(label); } catch { flash('Could not copy'); }
  };

  return (
    <div ref={bar} className="sel-bar" role="toolbar" aria-label="Selected text"
      style={{ left: box.x, top: box.y, color: ink }} onMouseDown={e => e.preventDefault()}>
      {done ? <span className="sel-done" aria-live="polite">{done}</span> : (
        <>
          <button type="button" style={{ color: ink }} onClick={() => copy(`${text}\n\n${citation}`, 'Copied with citation')}>Copy</button>
          <button type="button" style={{ color: ink }} onClick={async () => {
            if (navigator.share) { try { await navigator.share({ url: link, text }); setBox(null); return; } catch { /* fall back */ } }
            copy(link, 'Link copied');
          }}>Share</button>
          <a style={{ color: ink }} href={`/search?q=${encodeURIComponent(text.slice(0, 300))}&mode=meaning`}>Ask</a>
          {lesson && (
            <button type="button" style={{ color: ink }} onClick={() => {
              const ar = (text.match(/[؀-ۿ]/g) || []).length / text.length > 0.3;
              saveAnnotation({
                id: `ann-${lesson.id}-${Date.now()}`, lessonId: lesson.id, lessonTitle: lesson.title,
                verseRange: lesson.verseRange, selectedText: text, language: ar ? 'ar' : 'en', color: 'gold',
                note: '', flagged: false, timestamp: Date.now(),
                citation: buildAnnotationCitation(lesson.id, lesson.title, lesson.verseRange),
              });
              window.dispatchEvent(new CustomEvent('annotation-saved'));
              flash('Saved to your notes');
            }}>Save</button>
          )}
          <a style={{ color: ink }} href={`/get-involved?about=error&ref=${encodeURIComponent(reportRef)}&quote=${encodeURIComponent(text.slice(0, 400))}`}>Report</a>
        </>
      )}
    </div>
  );
}
