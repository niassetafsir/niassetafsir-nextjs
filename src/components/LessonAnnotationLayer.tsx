'use client';
import { useEffect, useState } from 'react';
import AnnotationSidebar from '@/components/AnnotationSidebar';

interface Props {
  lessonId: number;
  lessonTitle: string;
  verseRange: string;
}

export default function LessonAnnotationLayer({ lessonId, lessonTitle, verseRange }: Props) {
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  // Saving now happens from the selection bar (SelectionActions).
  useEffect(() => {
    const on = () => setRefreshTrigger(t => t + 1);
    window.addEventListener('annotation-saved', on);
    return () => window.removeEventListener('annotation-saved', on);
  }, []);

  return (
    <>
      {/* Annotation sidebar — desktop only, right side */}
      <AnnotationSidebar
        lessonId={lessonId}
        lessonTitle={lessonTitle}
        verseRange={verseRange}
        refreshTrigger={refreshTrigger}
      />
    </>
  );
}
