import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import type { Subject } from '../../../lib/courseCatalog';

interface QuizQuestion {
  q: string;
  opts: string[];
  ans: number;
}

interface QuizEngineProps {
  subject: Subject | null;
  qIdx: number;
  setQIdx: (value: number | ((prev: number) => number)) => void;
  questionTimer: number;
  setQuestionTimer: (value: number | ((prev: number) => number)) => void;
  quizAnswers: { [k: number]: number };
  setQuizAnswers: (value: { [k: number]: number } | ((prev: { [k: number]: number }) => { [k: number]: number })) => void;
  quizScore: number;
  setQuizScore: (score: number) => void;
  quizSubmitted: boolean;
  setQuizSubmitted: (value: boolean) => void;
  tabWarnings: number;
  setTabWarnings: (value: number | ((prev: number) => number)) => void;
  onDeductPoints: (n: number) => void;
  onMarkComplete: (score: number) => void;
  onContinue: () => void;
  onRetry: () => void;
  onReread: () => void;
}

const QUIZ_QUESTIONS: Record<number, QuizQuestion[]> = {
  3101: [
    { q: 'Which concept bundles data and methods together?', opts: ['Encapsulation', 'Compilation', 'Iteration', 'Recursion'], ans: 0 },
    { q: 'A blueprint for creating objects is called?', opts: ['Method', 'Class', 'Loop', 'Array'], ans: 1 },
    { q: 'What does inheritance allow?', opts: ['Destroying objects', 'Sharing behavior across classes', 'Avoiding methods', 'Only static access'], ans: 1 },
    { q: 'Which keyword creates an object in Java?', opts: ['build', 'init', 'new', 'alloc'], ans: 2 },
    { q: 'Polymorphism means?', opts: ['One name, many forms', 'One form, many names', 'No inheritance', 'Private methods only'], ans: 0 },
    { q: 'A constructor is used to?', opts: ['Print output', 'Initialize objects', 'Delete classes', 'Import packages'], ans: 1 },
    { q: 'Which access modifier keeps a member inside the same class?', opts: ['public', 'protected', 'default', 'private'], ans: 3 },
    { q: 'Method overriding is linked with?', opts: ['Run-time polymorphism', 'Static import', 'Packages', 'Compilation errors'], ans: 0 },
    { q: 'An interface mainly helps with?', opts: ['Multiple behavior contracts', 'Memory cleanup', 'Looping', 'File storage'], ans: 0 },
    { q: 'Abstraction focuses on?', opts: ['Showing unnecessary details', 'Hiding implementation details', 'Avoiding objects', 'Only static code'], ans: 1 },
  ],
};

const GENERIC_QUIZ: QuizQuestion[] = [
  { q: 'Which revision strategy spaces practice over time?', opts: ['Passive rereading', 'Spaced repetition', 'Random guessing', 'Skipping review'], ans: 1 },
  { q: 'Active recall means?', opts: ['Reading notes silently', 'Testing memory without looking', 'Watching only videos', 'Highlighting text'], ans: 1 },
  { q: 'The Feynman technique works best when you?', opts: ['Explain simply in your own words', 'Memorize every line', 'Avoid examples', 'Study only once'], ans: 0 },
  { q: 'Interleaved practice helps by?', opts: ['Mixing related topics', 'Repeating one page forever', 'Ignoring weak areas', 'Avoiding quizzes'], ans: 0 },
  { q: 'A validation quiz mainly checks?', opts: ['Font choice', 'Real understanding', 'Typing speed', 'Browser history'], ans: 1 },
  { q: 'Long-term memory improves with?', opts: ['Cramming at the last minute', 'Repeated retrieval over time', 'Skipping sleep', 'Single-pass reading'], ans: 1 },
  { q: 'Why re-read after a failed quiz?', opts: ['To punish the learner', 'To strengthen the weak concepts', 'To reset points only', 'To avoid revision'], ans: 1 },
  { q: 'Why is reflection after study useful?', opts: ['It slows learning', 'It clarifies gaps and connections', 'It replaces practice', 'It avoids recall'], ans: 1 },
  { q: 'What is the best use of chapter checkpoints?', opts: ['Check progress and recall', 'Decorate notes', 'Skip exercises', 'Replace chapters'], ans: 0 },
  { q: 'Passing 7/10 suggests?', opts: ['Solid baseline understanding', 'Pure luck only', 'No need for revision', 'The quiz was invalid'], ans: 0 },
];

export const QuizEngine: React.FC<QuizEngineProps> = ({
  subject,
  qIdx,
  setQIdx,
  questionTimer,
  setQuestionTimer,
  quizAnswers,
  setQuizAnswers,
  quizScore,
  setQuizScore,
  quizSubmitted,
  setQuizSubmitted,
  tabWarnings,
  setTabWarnings,
  onDeductPoints,
  onMarkComplete,
  onContinue,
  onRetry,
  onReread,
}) => {
  const [warningBanner, setWarningBanner] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const questions = useMemo(() => (subject ? QUIZ_QUESTIONS[subject.id] ?? GENERIC_QUIZ : GENERIC_QUIZ), [subject]);
  const currentQuestion = questions[qIdx];

  useEffect(() => {
    if (quizSubmitted) return undefined;
    setQuestionTimer(45);
    setSelectedAnswer(quizAnswers[qIdx] ?? null);
    const timer = window.setInterval(() => {
      setQuestionTimer((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (qIdx < questions.length - 1) setQIdx((prevIdx) => prevIdx + 1);
          else submitQuiz();
          return 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [qIdx, questions.length, quizAnswers, quizSubmitted, setQIdx, setQuestionTimer]);

  useEffect(() => {
    if (quizSubmitted) return undefined;
    const handleVisibility = () => {
      if (!document.hidden) return;
      setTabWarnings((prev) => {
        const next = prev + 1;
        if (next >= 2) onDeductPoints(25);
        return next;
      });
      setWarningBanner(true);
      window.setTimeout(() => setWarningBanner(false), 3000);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [onDeductPoints, quizSubmitted, setTabWarnings]);

  const submitQuiz = () => {
    const correct = questions.reduce((total, question, index) => total + (quizAnswers[index] === question.ans ? 1 : 0), 0);
    setQuizScore(correct);
    setQuizSubmitted(true);
    if (correct >= 7) {
      confetti({ particleCount: 150, spread: 70, colors: ['#A855F7', '#22c55e', '#3B82F6', '#F59E0B'] });
      onMarkComplete(correct);
    }
  };

  const handleAnswer = (answerIdx: number) => {
    if (quizSubmitted) return;
    setSelectedAnswer(answerIdx);
    setQuizAnswers((prev) => ({ ...prev, [qIdx]: answerIdx }));
    window.setTimeout(() => {
      if (qIdx < questions.length - 1) setQIdx((prev) => prev + 1);
    }, 350);
  };

  const progress = (questionTimer / 45) * 100;

  if (!subject) return null;

  return (
    <div className="absolute inset-0 z-[110] overflow-y-auto bg-[rgb(var(--bg-main))] p-4 md:p-6">
      <div className="mx-auto max-w-3xl">
        {warningBanner && (
          <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-black text-red-300">
            ⚠️ Tab switch detected! -25 pts
          </div>
        )}

        <div className="rounded-[28px] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm font-black text-white">Q{qIdx + 1} of 10</div>
            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-black text-white">{questionTimer}s</div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
            <div className={`h-full rounded-full ${questionTimer <= 10 ? 'animate-pulse bg-red-500' : 'bg-gradient-to-r from-yellow-400 to-brand'}`} style={{ width: `${progress}%` }} />
          </div>

          {!quizSubmitted ? (
            <>
              <h2 className="mt-8 text-2xl font-black leading-snug text-white">{currentQuestion.q}</h2>
              <div className="mt-6 space-y-3">
                {currentQuestion.opts.map((option, index) => {
                  const isPicked = selectedAnswer === index;
                  const isCorrect = currentQuestion.ans === index;
                  let stateClass = 'border-white/10 bg-white/5 text-white';
                  if (selectedAnswer !== null) {
                    if (isCorrect) stateClass = 'border-[#22c55e]/40 bg-[#22c55e]/10 text-white';
                    else if (isPicked) stateClass = 'border-red-500/40 bg-red-500/10 text-white';
                  }
                  return (
                    <button key={option} type="button" onClick={() => handleAnswer(index)} className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all ${stateClass}`}>
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/20 text-sm font-black">{['A', 'B', 'C', 'D'][index]}</span>
                      <span className="text-sm font-semibold">{option}</span>
                    </button>
                  );
                })}
              </div>

              {qIdx === 9 && quizAnswers[9] !== undefined && (
                <button type="button" onClick={submitQuiz} className="mt-6 w-full rounded-2xl bg-brand px-6 py-4 text-sm font-black text-white">
                  Submit Quiz
                </button>
              )}
            </>
          ) : (
            <div className="mt-8 text-center">
              <div className={`text-6xl font-black ${quizScore >= 7 ? 'text-[#22c55e]' : 'text-red-400'}`}>{quizScore}/10</div>
              <div className={`mt-3 text-xl font-black ${quizScore >= 7 ? 'text-[#22c55e]' : 'text-red-400'}`}>
                {quizScore >= 7 ? 'Excellent! You passed 🎉' : 'Need 7/10 to pass'}
              </div>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {quizScore < 7 ? (
                  <>
                    <button type="button" onClick={onRetry} className="rounded-2xl bg-white/5 px-5 py-3 text-sm font-black text-white">
                      Retry Quiz
                    </button>
                    <button type="button" onClick={onReread} className="rounded-2xl bg-white px-5 py-3 text-sm font-black text-black">
                      Re-read Material
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={onContinue} className="rounded-2xl bg-brand px-5 py-3 text-sm font-black text-white">
                    Continue →
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="mt-6 text-xs font-bold text-gray-500">Warnings: {tabWarnings}</div>
        </div>
      </div>
    </div>
  );
};
