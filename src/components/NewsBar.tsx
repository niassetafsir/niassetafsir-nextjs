'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

// What is new, shown once to people who have visited before (AK, Jan 2027).
// First-time visitors are marked as having seen it, so the bar greets returning
// readers only. Change NEWS.id for the next announcement.
const NEWS = {
  id: '2027-01-app-readalong',
  href: '/app',
  text: 'New: the Manṭiq al-Fayḍa app, with Shaykh Ibrāhīm’s voice, the Arabic and the English on your phone, offline.',
  link: 'Open the app',
};
const SEEN = 'site-news';
const VISITED = 'site-visited';

export default function NewsBar() {
  const pathname = usePathname() || '';
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN) === NEWS.id) return;
      if (!localStorage.getItem(VISITED)) {
        localStorage.setItem(VISITED, '1');
        localStorage.setItem(SEEN, NEWS.id);
        return;
      }
      setShow(true);
    } catch { /* storage unavailable: say nothing */ }
  }, []);
  if (!show || pathname.startsWith('/app') || pathname.endsWith('/print')) return null;
  const done = () => {
    try { localStorage.setItem(SEEN, NEWS.id); } catch { /* unavailable */ }
    setShow(false);
  };
  return (
    <div className="news-bar" role="status" dir="ltr" lang="en">
      <div className="news-bar-in">
        <p>{NEWS.text} <a className="news-link" href={NEWS.href} onClick={done}>{NEWS.link}</a></p>
        <button type="button" onClick={done} aria-label="Close">×</button>
      </div>
    </div>
  );
}
