import React from 'react';
import { StudyViewer } from '../features/study/StudyViewer';

interface StudyPageProps {
  courseId: string;
  onComplete: (sessionId: string) => void;
  onBack: () => void;
}

export function StudyPage({ courseId, onComplete, onBack }: StudyPageProps) {
  return (
    <>
      {/* This is a pure Page wrapper. It handles no tracking logic.
        It simply takes the routing props and passes them 
        into the smart StudyViewer feature component.
      */}
      <StudyViewer 
        courseId={courseId} 
        onComplete={onComplete} 
        onBack={onBack} 
      />
    </>
  );
}