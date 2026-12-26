import type { MetadataRoute } from 'next';

// The installable app: what a phone shows when the reader adds the site to the
// home screen, and what the Play Store wrapper reads later. The icon is the
// gold eight-point star of the book covers with the flood lines of the Fayḍa.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Manṭiq al-Fayḍa',
    short_name: 'Manṭiq al-Fayḍa',
    description: 'Shaykh Ibrāhīm Niasse and his students on the Qurʾān: Fī Riyāḍ al-Tafsīr in his own voice, in Arabic and English.',
    start_url: '/?source=app',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#1F2E52',
    theme_color: '#1F2E52',
    lang: 'en',
    dir: 'ltr',
    categories: ['books', 'education'],
    icons: [
      { src: '/app-icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/app-icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/app-icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
