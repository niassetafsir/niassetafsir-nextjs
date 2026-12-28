'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

/**
 * One form.
 *
 * There were five pages here: a hub, and four forms at 81, 81, 86 and 96 lines.
 * The line counts were the tell -- the same form with a different heading, a
 * different Formspree endpoint, and on two of them one extra field. Someone who
 * wanted to say something first had to decide which of four doors their thought
 * belonged behind, and on a phone that meant a menu, a page load and a scroll
 * before reaching a text box.
 *
 * The four inboxes survive. Each topic still posts to its own Formspree
 * endpoint, so nothing changes about how messages arrive or sort; only the
 * number of pages does. The four old URLs redirect here with ?about= set, so
 * existing links land on the right topic with the right fields showing.
 */

// One form. "Report an error" links on passages arrive with ?about=error and keep
// their own inbox and the reference they carry.
const GENERAL = { endpoint: 'https://formspree.io/f/mgoradan', subject: 'Message — niassetafsir.org' };
const ERROR = { endpoint: 'https://formspree.io/f/mwvalyla', subject: 'Report an Error — niassetafsir.org' };

const field =
  'w-full bg-white/5 border border-white/15 focus:border-gold/40 rounded-lg px-4 py-3 ' +
  'font-english text-white text-base outline-none transition-all placeholder-white/25';

export default function GetInvolvedPage() {
  const [isError, setIsError] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  // A "Report an error" link on a passage carries where it is and what was selected.
  const [ref, setRef] = useState('');
  const [quote, setQuote] = useState('');

  // ?about= comes from the four redirects. Client-only: the server has no query
  // string during static generation, and reading it in render would be a
  // hydration mismatch.
  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get('about');
    if (a === 'error') setIsError(true);
    const q = new URLSearchParams(window.location.search);
    setRef(q.get('ref') ?? '');
    setQuote(q.get('quote') ?? '');
  }, []);

  const t = isError ? ERROR : GENERAL;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus('loading');
    const data = new FormData(e.currentTarget);
    try {
      const res = await fetch(t.endpoint, {
        method: 'POST', body: data, headers: { Accept: 'application/json' },
      });
      setStatus(res.ok ? 'success' : 'error');
    } catch {
      setStatus('error');
    }
  };

  if (status === 'success') {
    return (
      <main className="max-w-xl mx-auto px-5 py-16" dir="ltr">
        <div className="border border-gold/25 rounded-xl p-8 text-center bg-gold/5">
          <div className="text-2xl mb-3">✓</div>
          <p className="font-english text-white/80 text-base font-medium mb-1">Thank you</p>
          <p className="font-english text-white/40 text-sm">Your message has been received.</p>
          <Link href="/" className="inline-block mt-6 font-english text-sm text-gold/70 hover:text-gold border border-gold/20 hover:border-gold/40 px-5 py-2.5 rounded-lg transition-all">
            Return to the site
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-xl mx-auto px-5 py-10 sm:py-16" dir="ltr">
      <h1 className="font-english text-white text-2xl sm:text-3xl font-semibold mb-2">Get in Touch</h1>
      <p className="font-english text-white/70 text-base mb-2">
        Manṭiq al-Fayḍa is an ongoing scholarly project. Write to us with a correction to the Arabic, the
        English or a reference, with a suggestion, or with materials that belong in the collection.
      </p>
      <p className="font-english text-white/70 text-base mb-7">
        We welcome help with the Arabic, English, Wolof and Hausa texts, with checking them, and with the
        website.
      </p>


      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="hidden" name="_subject" value={t.subject} />

        <div>
          <label className="font-english text-xs text-white/45 block mb-1.5" htmlFor="gi-name">Name</label>
          <input id="gi-name" name="name" required type="text" autoComplete="name" placeholder="Your name" className={field} />
        </div>

        <div>
          <label className="font-english text-xs text-white/45 block mb-1.5" htmlFor="gi-email">Email</label>
          <input id="gi-email" name="email" required type="email" inputMode="email" autoComplete="email"
            placeholder="your@email.com" className={field} />
        </div>

        {isError && (
          <div>
            <label className="font-english text-xs text-white/45 block mb-1.5" htmlFor="gi-lesson">Lesson or page, if you know it</label>
            <input id="gi-lesson" name="lesson" type="text" placeholder="e.g. Lesson 3, p. 45" className={field} defaultValue={ref} key={`ref-${ref}`} />
          </div>
        )}

        <div>
          <label className="font-english text-xs text-white/45 block mb-1.5" htmlFor="gi-message">Message</label>
          <textarea id="gi-message" name="message" required rows={6}
            placeholder="Your message…" className={field + ' resize-none'}
            defaultValue={quote ? `“${quote}”\n\n` : ''} key={`q-${quote}`} />
        </div>

        <button type="submit" disabled={status === 'loading'}
          className="w-full font-english text-base text-bg bg-gold hover:bg-gold-light py-3.5 rounded-xl font-semibold transition-all disabled:opacity-50">
          {status === 'loading' ? 'Sending…' : 'Send'}
        </button>

        {status === 'error' && (
          <p className="font-english text-red-400/70 text-sm text-center">
            Something went wrong. Please email{' '}
            <a href="mailto:niassetafsirproject@gmail.com" className="underline">niassetafsirproject@gmail.com</a>.
          </p>
        )}
      </form>
    </main>
  );
}
