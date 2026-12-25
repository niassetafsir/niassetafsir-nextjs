import type { Lesson } from './types';

/** Lessons 31–56 take their recordings from AUDIO_MAP (LessonAudioBar.tsx), by
 * sūra, rather than from arabicAudioUrl in the lesson file: every one of them
 * has the Shaykh's Arabic recording since December 2026. */
export const hasRecording = (l: Pick<Lesson, 'id' | 'arabicAudioUrl' | 'arabicPlaylistId'>) =>
  Boolean(l.arabicAudioUrl || l.arabicPlaylistId || (l.id >= 31 && l.id <= 56));
