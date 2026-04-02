import React from 'react';
import { QuizEngine } from '../features/quiz/QuizEngine';

interface QuizPageProps {
  sessionId: string;
  onComplete: () => void;
}

export function QuizPage({ sessionId, onComplete }: QuizPageProps) {
  return (
    <>
      {/* This is a pure Page wrapper. It handles no business logic.
        It simply takes the URL parameters or props and passes them 
        into the smart QuizEngine feature component.
      */}
      <QuizEngine sessionId={sessionId} onComplete={onComplete} />
    </>
  );
}
