import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Offline',
  robots: { index: false, follow: false },
};

// Shown by the installed app (public/sw.js) when the reader opens a page that
// is not saved on the phone and there is no connection.
export default function OfflinePage() {
  return (
    <main dir="ltr" lang="en" translate="yes" className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl mb-4">You are offline</h1>
      <p className="mb-6">This page is not saved on your phone yet. The lessons and pages you have already opened can still be read without a connection.</p>
      <a href="/read" className="underline">Go to the lessons</a>
    </main>
  );
}
