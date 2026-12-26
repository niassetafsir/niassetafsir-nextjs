'use client';
import { useEffect, useState } from 'react';
import { AUDIO_MAP, LESSON_SURA } from './LessonAudioBar';

/*
 * "Save this lesson's recording for offline listening", for the installed app.
 *
 * A sūra's recording can run to hours (al-Baqara is 126 MB) and a lesson is
 * one stretch of it, so only that stretch is saved: the recordings are
 * constant-bitrate MP3 (48 kb/s, 6,000 bytes a second), which turns the
 * lesson's start and end times into byte ranges. The file's first 64 KB are
 * saved too, because the player reads the header before it seeks.
 *
 * The bytes go into the Cache Storage store `mf-audio-v1`, beside an index at
 * /__audio/index. public/sw.js answers the player's range requests from them
 * when there is no connection. Nothing downloads until the reader taps, and
 * the size is shown first: data costs money where many readers live.
 */

const STORE = 'mf-audio-v1';
const INDEX = '/__audio/index';
const BPS = 6000;            // bytes per second at 48 kb/s
const HEAD = 65536;
const LEAD = 15, TAIL = 900; // seconds of margin before the first passage and after the last
const OFF = 100000;          // times in the k-th later recording are stored + k * OFF (LessonPlayer)

type Seg = [number, number, string];
type Index = Record<string, { total: number; segs: Seg[]; lessons: number[] }>;

function plan(lessonId: number, starts?: Record<string, number>) {
  const sura = LESSON_SURA[lessonId];
  const times = Object.values(starts || {});
  const parts = new Map<number, [number, number]>();
  for (const t of times) {
    const k = Math.floor(t / OFF), x = t - k * OFF, p = parts.get(k);
    parts.set(k, p ? [Math.min(p[0], x), Math.max(p[1], x)] : [x, x]);
  }
  if (!parts.size) parts.set(0, [0, Infinity]); // no timings: the whole recording
  const out: { url: string; a: number; b: number }[] = [];
  parts.forEach(([s, e], k) => {
    const url = AUDIO_MAP[sura + k]?.url;
    if (!url) return;
    out.push({ url, a: Math.max(0, Math.floor((s - LEAD) * BPS)), b: e === Infinity ? Infinity : Math.ceil((e + TAIL) * BPS) });
  });
  return out;
}

async function readIndex(c: Cache): Promise<Index> {
  const r = await c.match(INDEX);
  return r ? r.json() : {};
}
const writeIndex = (c: Cache, ix: Index) => c.put(INDEX, new Response(JSON.stringify(ix), { headers: { 'Content-Type': 'application/json' } }));

export default function SaveLessonAudio({ lessonId, starts }: { lessonId: number; starts?: Record<string, number> }) {
  const [ok, setOk] = useState(false);
  const [saved, setSaved] = useState(false);
  const [size, setSize] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined' || !('caches' in window) || !('serviceWorker' in navigator)) return;
    const p = plan(lessonId, starts);
    if (!p.length) return;
    setOk(true);
    (async () => {
      const c = await caches.open(STORE), ix = await readIndex(c);
      setSaved(p.every(x => ix[x.url]?.lessons.includes(lessonId)));
      let n = 0;
      for (const x of p) {
        if (x.b !== Infinity) { n += x.b - x.a; continue; }
        const h = await fetch(x.url, { method: 'HEAD' }).catch(() => null);
        n += Number(h?.headers.get('content-length') || 0);
      }
      setSize(n + HEAD * p.length);
    })().catch(() => {});
  }, [lessonId, starts]);

  if (!ok) return null;
  const mb = (n: number) => `${Math.max(1, Math.round(n / 1e6))} MB`;

  async function save() {
    setErr(''); setBusy(0);
    try {
      const c = await caches.open(STORE), ix = await readIndex(c);
      const p = plan(lessonId, starts);
      let done = 0;
      for (const x of p) {
        // The recording's full length. Content-Range is not exposed to the page
        // across origins, Content-Length of a plain HEAD is.
        const head = await fetch(x.url, { method: 'HEAD' });
        const total = Number(head.headers.get('content-length') || 0);
        if (!total) throw new Error('size');
        const ranges: [number, number | null][] = [[0, HEAD - 1], [x.a, x.b === Infinity ? null : Math.min(x.b, total) - 1]];
        for (const [a, b] of ranges) {
          const res = await fetch(x.url, { headers: { Range: `bytes=${a}-${b ?? ''}` } });
          if (res.status !== 206 && res.status !== 200) throw new Error(String(res.status));
          const buf = await res.arrayBuffer();
          const start = res.status === 200 ? 0 : a;
          const key = `/__audio/seg/${encodeURIComponent(x.url)}/${start}`;
          await c.put(key, new Response(buf, { headers: { 'Content-Type': 'audio/mpeg' } }));
          const e = ix[x.url] || (ix[x.url] = { total, segs: [], lessons: [] });
          e.total = total || e.total;
          e.segs = e.segs.filter(s => s[2] !== key).concat([[start, start + buf.byteLength, key]]).sort((m, n) => m[0] - n[0]);
          done += buf.byteLength; setBusy(done);
        }
        const e = ix[x.url];
        if (!e.lessons.includes(lessonId)) e.lessons.push(lessonId);
      }
      await writeIndex(c, ix);
      setSaved(true);
    } catch {
      setErr('The download stopped. Check the connection and try again.');
    } finally { setBusy(null); }
  }

  async function remove() {
    const c = await caches.open(STORE), ix = await readIndex(c);
    for (const x of plan(lessonId, starts)) {
      const e = ix[x.url]; if (!e) continue;
      e.lessons = e.lessons.filter(l => l !== lessonId);
      if (!e.lessons.length) { for (const s of e.segs) await c.delete(s[2]); delete ix[x.url]; }
    }
    await writeIndex(c, ix);
    setSaved(false);
  }

  const btn: React.CSSProperties = { border: '1px solid currentColor', background: 'none', padding: '6px 12px', minHeight: 40, cursor: 'pointer' };
  return (
    <div dir="ltr" lang="en" translate="yes" className="font-english text-sm px-6 pt-3 pb-1 flex flex-wrap items-center gap-3" style={{ opacity: 0.85 }}>
      {saved ? (<>
        <span>This lesson's recording is saved on your phone.</span>
        <button type="button" style={btn} onClick={remove}>Remove</button>
      </>) : busy !== null ? (
        <span role="status">Saving… {mb(busy)}{size ? ` of ${mb(size)}` : ''}</span>
      ) : (<>
        <button type="button" style={btn} onClick={save}>Save recording for offline{size ? ` · ${mb(size)}` : ''}</button>
        {err && <span role="alert">{err}</span>}
      </>)}
    </div>
  );
}
