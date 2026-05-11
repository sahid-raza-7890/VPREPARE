import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import type { Subject } from '../../../lib/courseCatalog';
import { EarningBreakdown } from '../../../components/EarningBreakdown';
import { getQuizMultiplier, getStreakMultiplier } from '../../../lib/earningConstants';
import { supabase } from '../../../lib/supabase';
import { useUserStore } from '../../../store/userStore';
import { useCamera } from '../../../hooks/useCamera';
import { CameraProctor } from '../../../components/CameraProctor';
import { TierDictionary, Tier } from '../../../config/terminology';
import { useMemo, useCallback } from 'react';
import { useCheatDetection } from '../../../hooks/useCheatDetection';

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
  sessionId: string | null;
  earningData: { readingPts: number; verifiedMinutes: number; qualityScore: number };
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

/** Points deducted per tab switch during quiz */
const TAB_SWITCH_PENALTY = 50;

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
  sessionId,
  earningData,
  onDeductPoints,
  onMarkComplete,
  onContinue,
  onRetry,
  onReread,
}) => {
  const [warningBanner, setWarningBanner] = useState(false);
  const [warningText, setWarningText] = useState('');
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showEarnings, setShowEarnings] = useState(false);
  const { stream, error: cameraError, isLoading: cameraLoading, startCamera, stopCamera } = useCamera();
  const [cameraActive, setCameraActive] = useState(false);
  const [dbQuestions, setDbQuestions] = useState<QuizQuestion[]>([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(true);

  const terms = useMemo(() => {
    const tier: Tier = subject?.tier || 'intermediate';
    return TierDictionary[tier];
  }, [subject?.tier]);

  useEffect(() => {
    const fetchQuestions = async () => {
      if (!subject) return;
      setIsLoadingQuestions(true);
      try {
        console.log(`🧠 Fetching quiz data for subject: ${subject.name} (${subject.id})`);
        
        let allQuestions: QuizQuestion[] = [];

        // 1. V2 PATH: Check if subject already has units with quiz_json (from useDynamicCatalog)
        if ((subject as any).isDynamic && subject.units && subject.units.some((u: any) => u.quiz_json && u.quiz_json.length > 0)) {
          console.log("✅ Using V2 Pre-loaded Quiz Data");
          subject.units.forEach((u: any) => {
            if (u.quiz_json && Array.isArray(u.quiz_json)) {
              u.quiz_json.forEach((q: any) => {
                console.log("Quiz Engine - Parsing raw question:", q);
                allQuestions.push({
                  q: q.question_text || q.q || q.scenario || q.text || q.question || 'Missing Question Text',
                  opts: q.options || q.opts || q.choices || [],
                  ans: q.correct_index ?? (q.options ? q.options.indexOf(q.correct_answer) : (q.ans ?? 0))
                });
              });
            }
          });
        }

        // 2. V1 FALLBACK: If still empty, try legacy tables
        if (allQuestions.length === 0) {
          console.log("⚠️ Falling back to legacy question tables...");
          const [stdRes, lessonRes] = await Promise.all([
            supabase.from('questions').select('question, options, correct_answer').eq('course_id', subject.id).limit(5),
            supabase.from('lessons').select('content_json').eq('course_id', subject.id).eq('status', 'published')
          ]);

          if (stdRes.data) {
            stdRes.data.forEach(q => {
              const opts = Array.isArray(q.options) ? q.options : JSON.parse(q.options);
              allQuestions.push({
                q: q.question,
                opts,
                ans: opts.indexOf(q.correct_answer)
              });
            });
          }

          if (lessonRes.data) {
            lessonRes.data.forEach(l => {
              const lessonQs = l.content_json?.quiz_questions;
              if (Array.isArray(lessonQs)) {
                lessonQs.forEach(lq => {
                  allQuestions.push({
                    q: lq.scenario,
                    opts: lq.options,
                    ans: lq.correct_index
                  });
                });
              }
            });
          }
        }

        if (allQuestions.length > 0) {
          setDbQuestions(allQuestions.slice(0, 10)); // Max 10 questions
        } else {
          console.warn("❌ No questions found, using generic bank.");
          setDbQuestions(QUIZ_QUESTIONS[subject.id as any] ?? GENERIC_QUIZ);
        }
      } catch (err) {
        console.error('❌ Failed to fetch questions:', err);
        setDbQuestions(GENERIC_QUIZ);
      } finally {
        setIsLoadingQuestions(false);
      }
    };
    fetchQuestions();
  }, [subject]);

  const questions = dbQuestions.length > 0 ? dbQuestions : GENERIC_QUIZ;
  const currentQuestion = questions[qIdx];
  const { streakDays } = useUserStore();
  const quizMultiplier = getQuizMultiplier(quizScore);
  const streakMultiplier = getStreakMultiplier(streakDays);

  // ── CAMERA GATE: Initialize on mount (strict blocking) ──
  useEffect(() => {
    if (!quizSubmitted && !cameraActive) {
      void startCamera().then(() => setCameraActive(true)).catch(() => {
        console.error('❌ Camera access denied. Cannot proceed without proctoring.');
      });
    }
  }, [cameraActive, quizSubmitted, startCamera]);

  // ── CHEAT DETECTION INTERCEPT ──
  const handleCheatDetected = useCallback((reason: string) => {
    if (quizSubmitted) return;
    setTabWarnings((prev) => prev + 1);
    onDeductPoints(TAB_SWITCH_PENALTY);
    setQuizAnswers((prev) => ({ ...prev, [qIdx]: -1 }));
    setWarningText(`🚨 Security Alert: ${reason} Question auto-failed. -${TAB_SWITCH_PENALTY} pts.`);
    setWarningBanner(true);
    window.setTimeout(() => setWarningBanner(false), 4000);

    if (qIdx < questions.length - 1) {
      setTimeout(() => setQIdx((prev) => prev + 1), 500);
    } else {
      setTimeout(() => {
        setQuizSubmitted(true);
        setQIdx(questions.length);
      }, 500);
    }
  }, [qIdx, questions.length, quizSubmitted, onDeductPoints, setQIdx, setQuizAnswers, setTabWarnings]);

  useCheatDetection(stream, handleCheatDetected, !quizSubmitted && !isLoadingQuestions);

  // ── CLEANUP: Stop camera on unmount or finish ──
  useEffect(() => {
    if (quizSubmitted) stopCamera();
    return () => stopCamera();
  }, [quizSubmitted, stopCamera]);

  // ── QUESTION TIMER (15s per question, auto-advance on timeout) ──
  useEffect(() => {
    if (quizSubmitted || isLoadingQuestions || !stream) return undefined;
    setQuestionTimer(15);
    setSelectedAnswer(quizAnswers[qIdx] ?? null);
    const timer = window.setInterval(() => {
      setQuestionTimer((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setQuizAnswers((prevAns) => ({ ...prevAns, [qIdx]: -1 }));
          if (qIdx < questions.length - 1) setQIdx((prevIdx) => prevIdx + 1);
          else submitQuiz();
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [qIdx, questions.length, quizAnswers, quizSubmitted, stream, setQIdx, setQuestionTimer, isLoadingQuestions]);

  // ── ANTI-CHEAT: TAB SWITCH DETECTION ──
  useEffect(() => {
    if (quizSubmitted) return undefined;
    const handleVisibility = () => {
      if (!document.hidden) return;
      setTabWarnings((prev) => prev + 1);
      onDeductPoints(TAB_SWITCH_PENALTY);
      setQuizAnswers((prev) => ({ ...prev, [qIdx]: -1 }));
      if (qIdx < questions.length - 1) {
        setTimeout(() => setQIdx((prev) => prev + 1), 500);
      }
      setWarningText(`⚠️ Tab switch detected! Question auto-failed. -${TAB_SWITCH_PENALTY} pts deducted.`);
      setWarningBanner(true);
      window.setTimeout(() => setWarningBanner(false), 4000);
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [onDeductPoints, qIdx, questions.length, quizSubmitted, setQIdx, setQuizAnswers, setTabWarnings]);

  const submitQuiz = async () => {
    const correct = questions.reduce((total, question, index) => total + (quizAnswers[index] === question.ans ? 1 : 0), 0);
    setQuizScore(correct);
    setQuizSubmitted(true);
    stopCamera();

    if (correct >= 7) {
      confetti({ particleCount: 150, spread: 70, colors: ['#A855F7', '#22c55e', '#3B82F6', '#F59E0B'] });
      onMarkComplete(correct);

      if (sessionId) {
        try {
          const qMult = getQuizMultiplier(correct);
          const sMult = getStreakMultiplier(streakDays);
          const { data: totalPts } = await supabase.rpc('finalize_reading_session', {
            p_session_id: sessionId,
            p_quiz_multiplier: qMult,
            p_streak_multiplier: sMult,
          });

          if (totalPts && totalPts > earningData.readingPts) {
            const bonus = totalPts - earningData.readingPts;
            if (bonus > 0) useUserStore.getState().addPoints(bonus);
          }
          setShowEarnings(true);
        } catch (err) {
          console.error('[QuizEngine] Finalization failed:', err);
          setShowEarnings(true);
        }
      } else {
        setShowEarnings(true);
      }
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

  const progress = (questionTimer / 15) * 100;

  if (!subject) return null;

  return (
    <div className="fixed inset-0 z-[110] overflow-y-auto bg-[rgb(var(--bg-main))] p-4 md:p-6 flex flex-col items-center pt-24 md:pt-32 pb-12">
      <div className="w-full max-w-3xl">
        {warningBanner && (
          <div className="mb-4 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-black text-red-300 animate-pulse">
            {warningText || `⚠️ Tab switch detected! -${TAB_SWITCH_PENALTY} pts`}
          </div>
        )}

        {/* PROCTOR FEED — Floating Corner */}
        {!quizSubmitted && (
          <div className="fixed bottom-6 right-6 z-[150] w-64 shadow-2xl animate-[slide-up-fade_0.5s_ease-out]">
            <CameraProctor 
              stream={stream} 
              error={cameraError} 
              isLoading={cameraLoading} 
              onRetry={startCamera} 
            />
          </div>
        )}

        {/* LOADING DATA GATE */}
        {isLoadingQuestions && !quizSubmitted && (
          <div className="rounded-[28px] border border-white/10 bg-[rgb(var(--bg-card))] p-10 text-center animate-pulse">
            <h2 className="text-xl font-black text-white">Loading Dynamic {terms.course}...</h2>
            <p className="text-sm text-gray-500 mt-2">Syncing AI patterns with your session.</p>
          </div>
        )}

        {/* CAMERA ACCESS GATE — Blocking: requires camera stream to proceed */}
        {!stream && !quizSubmitted && !isLoadingQuestions && (
          <div className="rounded-[28px] border border-white/10 bg-[rgb(var(--bg-card))] p-10 text-center">
            {cameraLoading ? (
              <div className="flex flex-col items-center">
                <div className="w-12 h-12 border-4 border-brand/20 border-t-brand rounded-full animate-spin mb-6" />
                <h2 className="text-2xl font-black text-white">Initializing Proctor...</h2>
                <p className="mt-4 text-gray-400 max-w-sm mx-auto">Ensuring secure environment. Please wait or check browser permissions.</p>
              </div>
            ) : (
              <>
                <div className="mx-auto w-20 h-20 rounded-full bg-brand/10 flex items-center justify-center text-4xl mb-6">📷</div>
                <h2 className="text-2xl font-black text-white">Camera Access Required</h2>
                <p className="mt-4 text-gray-400 max-w-sm mx-auto">To ensure the integrity of your session earnings, camera access is required while taking the quiz.</p>
                {cameraError && <p className="mt-4 text-rose-400 font-bold text-sm bg-rose-400/10 p-3 rounded-xl">{cameraError}</p>}
                <div className="mt-8 flex flex-col items-center gap-3">
                  <button 
                    onClick={startCamera}
                    className="rounded-2xl bg-brand px-8 py-4 text-sm font-black text-white shadow-lg shadow-brand/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    Grant Camera Access
                  </button>
                </div>
                <p className="mt-6 text-[10px] font-black uppercase tracking-widest text-gray-500">Live AI {terms.quiz}ing Active</p>
              </>
            )}
          </div>
        )}

        {(stream || quizSubmitted) && !isLoadingQuestions && (
          <div className="rounded-[28px] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="text-sm font-black text-white">{terms.unit[0]}{qIdx + 1} of {questions.length}</div>
            <div className="flex items-center gap-3">
              {tabWarnings > 0 && (
                <div className="rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1 text-xs font-black text-red-400">
                  ⚠ {tabWarnings} warning{tabWarnings > 1 ? 's' : ''}
                </div>
              )}
              <div className={`rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-black ${questionTimer <= 10 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
                {questionTimer}s
              </div>
            </div>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/5">
            <div className={`h-full rounded-full transition-all ${questionTimer <= 10 ? 'animate-pulse bg-red-500' : 'bg-gradient-to-r from-yellow-400 to-brand'}`} style={{ width: `${progress}%` }} />
          </div>

          {!quizSubmitted && currentQuestion ? (
            <>
              <h2 className="mt-8 text-2xl font-black leading-snug text-white text-gray-100 z-10 relative">
                {currentQuestion.q}
              </h2>
              <div className="mt-6 space-y-3">
                {Array.isArray(currentQuestion.opts) ? currentQuestion.opts.map((option, index) => {
                  const isPicked = selectedAnswer === index;
                  const isCorrect = currentQuestion.ans === index;
                  let stateClass = 'border-white/10 bg-white/5 text-white';
                  if (selectedAnswer !== null) {
                    if (isPicked) stateClass = 'border-brand/40 bg-brand/10 text-brand';
                  }
                  return (
                    <button key={option} type="button" onClick={() => handleAnswer(index)} className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-all text-white ${stateClass}`}>
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/20 text-sm font-black text-white">{['A', 'B', 'C', 'D'][index]}</span>
                      <span className="text-sm font-semibold text-white">{option}</span>
                    </button>
                  );
                }) : (
                  <div className="p-4 text-center text-sm text-gray-500 bg-white/5 rounded-xl border border-white/10">
                    AI is currently finalizing these questions. Check back soon.
                  </div>
                )}
              </div>

              {qIdx === (questions.length - 1) && quizAnswers[qIdx] !== undefined && (
                <button type="button" onClick={submitQuiz} className="mt-6 w-full rounded-2xl bg-brand px-6 py-4 text-sm font-black text-white">
                  Submit {terms.quiz}
                </button>
              )}
            </>
          ) : quizSubmitted && (
            <div className="mt-8 text-center">
              <div className={`text-6xl font-black ${quizScore >= 7 ? 'text-[#22c55e]' : 'text-red-400'}`}>{quizScore}/{questions.length}</div>
              <div className={`mt-3 text-xl font-black ${quizScore >= 7 ? 'text-[#22c55e]' : 'text-red-400'}`}>
                {quizScore >= 7 ? `Excellent! You passed ${terms.quiz} 🎉` : `Need 7/10 to pass ${terms.quiz}`}
              </div>

              {/* Earning Breakdown — only shown after passing */}
              {showEarnings && quizScore >= 7 && (
                <EarningBreakdown
                  readingPts={earningData.readingPts}
                  verifiedMinutes={earningData.verifiedMinutes}
                  qualityScore={earningData.qualityScore}
                  quizScore={quizScore}
                  quizMultiplier={quizMultiplier}
                  streakMultiplier={streakMultiplier}
                  streakDays={streakDays}
                />
              )}

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {quizScore < 7 ? (
                  <>
                    <button type="button" onClick={onRetry} className="rounded-2xl bg-white/5 px-5 py-3 text-sm font-black text-white">
                      Retry {terms.quiz}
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

          <div className="mt-6 flex items-center justify-between text-xs font-bold text-gray-500">
            <span>Warnings: {tabWarnings}</span>
            {earningData.readingPts > 0 && (
              <span className="text-emerald-400">Session: +{earningData.readingPts} pts earned</span>
            )}
          </div>
        </div>
      )}
    </div>
  </div>
  );
};
