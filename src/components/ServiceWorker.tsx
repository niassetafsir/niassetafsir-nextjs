'use client';
import { useEffect, useState } from 'react';

// Registers public/sw.js (offline reading for the installed app) and offers a
// refresh when a new version of the site is ready. It never reloads on its
// own: a reader in the middle of a recording would lose their place.
export default function ServiceWorker() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      reloading = true;
      window.location.reload();
    });
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      if (reg.waiting && navigator.serviceWorker.controller) setWaiting(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) setWaiting(nw);
        });
      });
    }).catch(() => {});
  }, []);

  if (!waiting) return null;
  return (
    <div dir="ltr" lang="en" translate="yes" role="status"
      style={{ position: 'fixed', left: '50%', transform: 'translateX(-50%)', bottom: 84, zIndex: 60,
        background: '#1F2E52', color: '#E8D4A0', border: '1px solid #C9A84C', padding: '10px 14px',
        display: 'flex', gap: 12, alignItems: 'center', fontSize: 15, maxWidth: 'calc(100% - 24px)' }}>
      <span>A new version of the site is ready.</span>
      <button type="button" onClick={() => waiting.postMessage('SKIP_WAITING')}
        style={{ background: '#C9A84C', color: '#0E1730', border: 0, padding: '6px 12px', minHeight: 36, fontWeight: 600 }}>
        Refresh
      </button>
    </div>
  );
}
