'use client';
import { useState, useRef } from 'react';
import Link from 'next/link';
import { lessonLinkForVerse } from '@/lib/lessonForVerse';
import { SURAH_LIST } from '@/lib/verseRanges';
import { AUDIO_MAP } from '@/components/LessonAudioBar';

const IA_ITEM = 'Baye-tafsir';
const IA_BASE = `https://archive.org/download/${IA_ITEM}`;

// Every sūra with a recording, from the same map the lesson pages play from.
const ARABIC_AUDIO = SURAH_LIST.filter(s => AUDIO_MAP[s.id]).map(s => ({
  num: s.id, sura: s.nameEn, suraAr: s.nameAr, url: AUDIO_MAP[s.id].original ?? AUDIO_MAP[s.id].url,
}));

const KHATM_URL = 'https://utfs.io/f/THPX9CeGNWHP3m1j6FH3ODvN1ErmqXxKoUcMVw0ufZBApQCW';

type Tab = 'arabic' | 'wolof';

export default function ListenPage() {
  const [tab, setTab] = useState<Tab>('arabic');
  const [playing, setPlaying] = useState<number | null>(null);
  const audioRefs = useRef<Record<number, HTMLAudioElement | null>>({});

  const handlePlay = (num: number) => {
    // Pause all others
    Object.entries(audioRefs.current).forEach(([key, el]) => {
      if (el && parseInt(key) !== num) { el.pause(); }
    });
    setPlaying(num);
  };

  return (
    <main className="max-w-2xl mx-auto px-4 pb-32 pt-6" dir="ltr">

      {/* Header */}
      <div className="mb-6 text-center">
        <div className="font-arabic text-gold text-2xl font-bold mb-1" dir="rtl">
          تسجيلات التفسير
        </div>
        <h1 className="font-english font-semibold text-lg mb-1"
          style={{color:'var(--body-text, rgba(255,255,255,0.9))'}}>
          Listen to the Tafsīr
        </h1>
        <p className="font-english text-xs italic"
          style={{color:'var(--body-sub, rgba(255,255,255,0.45))'}}>
          Shaykh Ibrāhīm Niasse · Original recordings, 1383 AH / 1964
        </p>
        <p className="font-english text-[13px] leading-relaxed mt-3"
          style={{color:'var(--body-sub, rgba(255,255,255,0.7))'}}>
          The original recordings of Shaykh Ibrāhīm&rsquo;s Qurʾānic lessons. The Arabic recordings are arranged
          by sūra, and each opens the written text of the same sūra. The Wolof tafsīr is held in full on the
          Internet Archive.
        </p>
      </div>

      {/* Tab toggle */}
      <div className="flex rounded-xl overflow-hidden border border-white/10 mb-6" role="tablist">
        <button role="tab" aria-selected={tab === 'arabic'}
          onClick={() => setTab('arabic')}
          className="flex-1 py-3 font-english text-sm font-semibold transition-all"
          style={{
            background: tab === 'arabic' ? '#6B2424' : 'transparent',
            color: tab === 'arabic' ? '#F5EDD6' : 'rgba(255,255,255,0.45)',
          }}>
          Arabic Tafsīr
        </button>
        <button role="tab" aria-selected={tab === 'wolof'}
          onClick={() => setTab('wolof')}
          className="flex-1 py-3 font-english text-sm font-semibold transition-all"
          style={{
            background: tab === 'wolof' ? '#1A3A5C' : 'transparent',
            color: tab === 'wolof' ? '#E8F0F5' : 'rgba(255,255,255,0.45)',
          }}>
          Wolof Tafsīr
        </button>
      </div>

      {/* Arabic Tafsīr */}
      {tab === 'arabic' && (
        <div className="space-y-3">
          {ARABIC_AUDIO.map(item => (
            <div key={item.num}
              className="rounded-xl border px-4 py-3 transition-all"
              style={{
                borderColor: playing === item.num ? '#6B2424' : 'rgba(201,168,76,0.2)',
                background: playing === item.num ? 'rgba(107,36,36,0.08)' : 'transparent',
              }}>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="font-english text-sm font-bold"
                    style={{color: playing === item.num ? '#6B2424' : 'var(--body-text, rgba(255,255,255,0.9))'}}>
                    {item.sura}
                  </span>
                  <span className="font-english text-[10px] ml-2"
                    style={{color:'var(--body-faint, rgba(255,255,255,0.35))'}}>
                    Sūra {item.num}
                  </span>
                </div>
                <span className="flex items-center gap-3">
                  <Link href={lessonLinkForVerse(item.num, 1)} className="font-english text-[11px] text-gold/80 hover:text-gold underline">
                    Read the text
                  </Link>
                  <span className="font-arabic text-sm" dir="rtl"
                    style={{color:'var(--body-sub, rgba(255,255,255,0.5))'}}>
                    {item.suraAr}
                  </span>
                </span>
              </div>
              {playing === item.num ? (
                <audio
                  controls
                  autoPlay
                  preload="none"
                  className="w-full"
                  style={{accentColor:'#C9A84C', height:'36px'}}
                  ref={el => { audioRefs.current[item.num] = el; }}
                >
                  <source src={item.url} type="audio/mpeg" />
                </audio>
              ) : (
                <button type="button" onClick={() => handlePlay(item.num)}
                  className="font-english text-[13px] rounded-full border px-4"
                  style={{minHeight: 40, borderColor: 'rgba(140,58,43,0.45)', color: 'var(--f-red, #8C3A2B)', background: 'none'}}
                  aria-label={`Listen to Sūrat ${item.sura}`}>
                  ▶ Listen
                </button>
              )}
            </div>
          ))}

          {/* Duʿāʾ Khatm */}
          <div className="rounded-xl border px-4 py-3 mt-4"
            style={{borderColor:'rgba(201,168,76,0.35)', background:'rgba(201,168,76,0.05)'}}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-english text-sm font-bold text-gold">
                Duʿāʾ Khatm al-Qurʾān
              </span>
              <span className="font-arabic text-sm text-gold" dir="rtl">دعاء الختم</span>
            </div>
            <p className="font-english text-xs italic mb-2"
              style={{color:'var(--body-faint, rgba(255,255,255,0.4))'}}>
              Supplication at the Completion of the Qurʾān
            </p>
            <audio controls preload="none" className="w-full" style={{accentColor:'#C9A84C', height:'36px'}}>
              <source src={KHATM_URL} type="audio/mpeg" />
            </audio>
          </div>

        </div>
      )}

      {/* Wolof Tafsīr */}
      {tab === 'wolof' && (
        <div className="space-y-3">
          <div className="rounded-xl border px-5 py-5 text-center"
            style={{borderColor:'rgba(26,58,92,0.4)', background:'rgba(26,58,92,0.08)'}}>
            <div className="font-arabic text-xl mb-2" dir="rtl"
              style={{color:'#1A3A5C'}}>
              التفسير الولوفي
            </div>
            <p className="font-english text-sm font-semibold mb-1"
              style={{color:'var(--body-text, rgba(255,255,255,0.85))'}}>
              122 Sessions — Complete Wolof Commentary
            </p>
            <p className="font-english text-xs mb-4"
              style={{color:'var(--body-sub, rgba(255,255,255,0.45))'}}>
              Shaykh Ibrāhīm Niasse · Recorded in Medina Baye, Kaolack
            </p>
            <a
              href={`https://archive.org/details/${IA_ITEM}`}
              target="_blank" rel="noopener"
              className="inline-block font-english text-sm font-semibold px-6 py-2.5 rounded-full transition-all"
              style={{background:'#1A3A5C', color:'#E8F0F5'}}>
              Listen on Internet Archive ↗
            </a>
            <p className="font-english text-[10px] mt-3"
              style={{color:'var(--body-faint, rgba(255,255,255,0.3))'}}>
              Opens in a new tab · Free access · No account required
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
