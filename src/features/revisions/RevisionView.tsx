import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useUserStore } from '../../store/userStore';

// Revision Quiz Questions bank
const REVISION_QUIZ_BANK: Record<string, { q: string; opts: string[]; ans: number }[]> = {
  Mathematics: [
    { q: 'What is the derivative of sin(x)?', opts: ['cos(x)', '-cos(x)', 'tan(x)', '-sin(x)'], ans: 0 },
    { q: 'The quadratic formula solves equations of what form?', opts: ['ax + b = 0', 'ax² + bx + c = 0', 'a/x + b = 0', 'ax³ + bx = 0'], ans: 1 },
    { q: 'lim(x→0) sin(x)/x equals?', opts: ['0', '∞', '1', 'undefined'], ans: 2 },
    { q: 'What is the integral of 1/x dx?', opts: ['x²', 'ln|x| + C', 'e^x', '1/x²'], ans: 1 },
    { q: 'If f(x) = x³, what is f\'(2)?', opts: ['6', '8', '12', '4'], ans: 2 },
    { q: 'The determinant of a 2x2 identity matrix is?', opts: ['0', '2', '1', '-1'], ans: 2 },
    { q: 'What is 0! (zero factorial)?', opts: ['0', '1', 'undefined', '-1'], ans: 1 },
    { q: 'In a right triangle, sin²θ + cos²θ = ?', opts: ['0', '2', '1', 'tan²θ'], ans: 2 },
    { q: 'The sum of angles in a triangle is?', opts: ['360°', '90°', '270°', '180°'], ans: 3 },
    { q: 'What is log₁₀(1000)?', opts: ['2', '3', '4', '10'], ans: 1 },
  ],
  Chemistry: [
    { q: 'What type of bond shares electrons equally?', opts: ['Ionic', 'Non-polar covalent', 'Metallic', 'Hydrogen'], ans: 1 },
    { q: 'pH of pure water at 25°C is?', opts: ['0', '14', '7', '1'], ans: 2 },
    { q: 'Which element has atomic number 6?', opts: ['Nitrogen', 'Oxygen', 'Carbon', 'Boron'], ans: 2 },
    { q: 'Avogadro\'s number is approximately?', opts: ['6.022 × 10²³', '3.14 × 10⁸', '1.602 × 10⁻¹⁹', '9.81 × 10¹'], ans: 0 },
    { q: 'An exothermic reaction...?', opts: ['Absorbs heat', 'Releases heat', 'Has no energy change', 'Requires a catalyst'], ans: 1 },
    { q: 'What is the molecular formula of glucose?', opts: ['C₆H₁₂O₆', 'C₂H₅OH', 'CH₄', 'NaCl'], ans: 0 },
    { q: 'Which gas is produced when acid reacts with metal?', opts: ['Oxygen', 'Carbon dioxide', 'Hydrogen', 'Nitrogen'], ans: 2 },
    { q: 'Electronegativity increases across a period because?', opts: ['Atomic radius increases', 'Nuclear charge increases', 'Electrons decrease', 'Shielding increases'], ans: 1 },
    { q: 'Le Chatelier\'s Principle deals with?', opts: ['Thermodynamics', 'Equilibrium shifts', 'Reaction rates', 'Atomic structure'], ans: 1 },
    { q: 'Oxidation involves?', opts: ['Gaining electrons', 'Losing electrons', 'Gaining protons', 'Losing neutrons'], ans: 1 },
  ],
  default: [
    { q: 'Active recall involves?', opts: ['Reading notes repeatedly', 'Testing yourself from memory', 'Highlighting text', 'Watching videos'], ans: 1 },
    { q: 'The Feynman Technique involves?', opts: ['Memorizing formulas', 'Explaining concepts simply', 'Solving past papers', 'Using flashcards only'], ans: 1 },
    { q: 'Interleaved practice means?', opts: ['Practicing one topic for hours', 'Mixing different topics', 'Studying in same order', 'Avoiding difficulty'], ans: 1 },
    { q: 'Which memory type is built through review?', opts: ['Short-term', 'Working', 'Long-term', 'Episodic'], ans: 2 },
    { q: 'What is the primary goal of a validation quiz?', opts: ['Grade with percentages', 'Verify genuine understanding', 'Rank globally', 'Test speed'], ans: 1 },
    { q: 'After passing, topics enter revision to reinforce?', opts: ['Short-term cramming', 'Long-term memory', 'One-time knowledge', 'Speed reading'], ans: 1 },
    { q: 'Retrieval practice is most effective when?', opts: ['Done once', 'Done with spacing', 'Done immediately', 'Skipped for reading'], ans: 1 },
    { q: 'Elaborative interrogation asks?', opts: ['Why?', 'When?', 'Where?', 'Who?'], ans: 0 },
    { q: 'Dual coding uses?', opts: ['Two languages', 'Words and visuals', 'Two textbooks', 'Audio and video'], ans: 1 },
    { q: 'Minimum 7/10 on revision quiz means?', opts: ['Random pass', 'Solid understanding', 'Retake needed', 'Done forever'], ans: 1 },
  ],
};

export const RevisionView: React.FC = () => {
  const { revisionQueue, addPoints, gradeRevisionCard, addNotification, deductPoints } = useUserStore();

  const [revisionView, setRevisionView] = useState<'list' | 'quiz'>('list');
  const [selectedRevision, setSelectedRevision] = useState<any>(null);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [quizQuestions, setQuizQuestions] = useState<{ q: string; opts: string[]; ans: number }[]>([]);
  
  // Anti-cheat
  const [tabWarnings, setTabWarnings] = useState(0);
  const [showTabWarning, setShowTabWarning] = useState(false);
  
  // Per-question timer (45 seconds)
  const [questionTimer, setQuestionTimer] = useState(45);
  // Global session timer (10 minutes = 600 seconds)
  const [globalTimer, setGlobalTimer] = useState(600);

  // Compute live statuses
  const sortedQueue = useMemo(() => {
    const now = new Date();
    return [...revisionQueue]
      .map(item => {
        const ef = item.easeFactor ?? 2.5;
        const interval = item.interval ?? 1;
        const reps = item.repetitions ?? 0;
        const nextReview = item.nextReview ?? new Date().toISOString();
        const reviewDate = new Date(nextReview);
        const diffMs = reviewDate.getTime() - now.getTime();
        const diffDays = diffMs / (1000 * 60 * 60 * 24);
        let liveStatus: 'overdue' | 'due' | 'upcoming';
        if (diffDays < 0) liveStatus = 'overdue';
        else if (diffDays < 1) liveStatus = 'due';
        else liveStatus = 'upcoming';
        return { ...item, easeFactor: ef, interval, repetitions: reps, nextReview, liveStatus, diffDays };
      })
      .sort((a, b) => {
        const order = { overdue: 0, due: 1, upcoming: 2 };
        return order[a.liveStatus] - order[b.liveStatus] || a.diffDays - b.diffDays;
      });
  }, [revisionQueue]);

  const overdueCt = sortedQueue.filter(r => r.liveStatus === 'overdue' || r.liveStatus === 'due').length;
  const avgStrength = sortedQueue.length > 0
    ? Math.round(sortedQueue.reduce((s, item) => s + Math.min(100, item.repetitions * 20 + (item.easeFactor - 1.3) * 30), 0) / sortedQueue.length)
    : 0;

  const handleStartRevision = (session: any) => {
    const subjectQuestions = REVISION_QUIZ_BANK[session.subject] || REVISION_QUIZ_BANK.default;
    // Shuffle and pick 10
    const shuffled = [...subjectQuestions].sort(() => Math.random() - 0.5).slice(0, 10);
    setQuizQuestions(shuffled);
    setSelectedRevision(session);
    setQIdx(0);
    setAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    setTabWarnings(0);
    setQuestionTimer(45);
    setGlobalTimer(600);
    setRevisionView('quiz');
  };

  // Global 10-minute countdown
  useEffect(() => {
    if (revisionView !== 'quiz' || quizSubmitted) return;
    const gTimer = setInterval(() => {
      setGlobalTimer(prev => {
        if (prev <= 1) {
          clearInterval(gTimer);
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(gTimer);
  }, [revisionView, quizSubmitted]);

  // 45-second per-question timer
  useEffect(() => {
    if (revisionView !== 'quiz' || quizSubmitted) return;
    setQuestionTimer(45);
    const timer = setInterval(() => {
      setQuestionTimer(prev => {
        if (prev <= 1) {
          // Auto-fail this question, move to next
          clearInterval(timer);
          if (qIdx < quizQuestions.length - 1) {
            setQIdx(qi => qi + 1);
          } else {
            // Auto-submit
            handleAutoSubmit();
          }
          return 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revisionView, qIdx, quizSubmitted]);

  // Anti-cheat: tab visibility detection
  const handleVisibilityChange = useCallback(() => {
    if (revisionView !== 'quiz' || quizSubmitted) return;
    if (document.hidden) {
      setTabWarnings(prev => {
        const newCount = prev + 1;
        if (newCount === 1) {
          setShowTabWarning(true);
        } else if (newCount >= 2) {
          deductPoints(25);
          addNotification({
            title: '⚠️ Anti-Cheat: Points Deducted',
            message: '-25 V-Rewards for switching tabs during revision quiz. Stay focused!',
            type: 'warning'
          });
          setShowTabWarning(true);
        }
        return newCount;
      });
    }
  }, [revisionView, quizSubmitted, deductPoints, addNotification]);

  useEffect(() => {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [handleVisibilityChange]);

  const handleAutoSubmit = () => {
    let correct = 0;
    quizQuestions.forEach((q, i) => { if (answers[i] === q.ans) correct++; });
    setQuizScore(correct);
    setQuizSubmitted(true);

    if (correct >= 7 && selectedRevision) {
      const reward = selectedRevision.reward * 2; // Double points on pass
      addPoints(reward);
      gradeRevisionCard(selectedRevision.id, correct >= 9 ? 5 : correct >= 7 ? 4 : 3);
      addNotification({
        title: '🏆 Revision Passed!',
        message: `Scored ${correct}/10 — earned ${reward} V-Rewards (2× bonus)!`,
        type: 'success'
      });
    }
  };

  const handleAnswerAndAdvance = (answerIdx: number) => {
    const newAnswers = { ...answers, [qIdx]: answerIdx };
    setAnswers(newAnswers);
    
    // Auto-advance after brief delay
    setTimeout(() => {
      if (qIdx < quizQuestions.length - 1) {
        setQIdx(qi => qi + 1);
      } else {
        // Last question — auto-submit
        let correct = 0;
        quizQuestions.forEach((q, i) => { if (newAnswers[i] === q.ans) correct++; });
        setQuizScore(correct);
        setQuizSubmitted(true);

        if (correct >= 7 && selectedRevision) {
          const reward = selectedRevision.reward * 2;
          addPoints(reward);
          gradeRevisionCard(selectedRevision.id, correct >= 9 ? 5 : correct >= 7 ? 4 : 3);
          addNotification({
            title: '🏆 Revision Passed!',
            message: `Scored ${correct}/10 — earned ${reward} V-Rewards (2× bonus)!`,
            type: 'success'
          });
        }
      }
    }, 400);
  };

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full h-full flex flex-col">
      {revisionView === 'list' && (
        <>
          <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl md:text-4xl font-black font-jakarta text-white mb-2">Revision Section</h2>
              <p className="text-gray-400 text-sm font-medium">Smart Active Review — reinforce concepts and lock them into long-term memory.</p>
            </div>
          </div>

          {/* Info Banner */}
          <div className="bg-gradient-to-r from-brand/20 to-transparent border border-brand/30 rounded-xl p-4 flex items-center gap-4 mb-6 shadow-[inset_0_0_20px_rgba(var(--brand-rgb),0.1)]">
            <div className="w-10 h-10 rounded-full bg-brand/20 flex items-center justify-center text-brand shrink-0"><span className="text-xl">🧠</span></div>
            <p className="text-xs text-gray-300 font-medium"><strong className="text-white tracking-wide">Smart Review Active:</strong> Each revision is a <strong className="text-brand bg-brand/10 px-1.5 py-0.5 rounded">high-stakes 10-question quiz.</strong> Score 7/10 to pass and earn <strong className="text-yellow-400">2× bonus points.</strong> No going back — answer carefully!</p>
          </div>

          {/* Stats Row */}
          <div className="flex flex-col sm:flex-row gap-4 mb-8">
            <div className="bg-[rgb(var(--bg-card))] border border-white/5 rounded-xl px-5 py-4 flex-1 flex justify-between items-center shadow-lg">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Memory Strength</span>
              <p className="text-2xl font-black text-white font-jakarta">{avgStrength}<span className="text-sm text-gray-500">%</span></p>
            </div>
            <div className={`bg-[rgb(var(--bg-card))] border rounded-xl px-5 py-4 flex-1 flex justify-between items-center ${overdueCt > 0 ? 'border-red-500/20 shadow-[0_0_15px_rgba(239,68,68,0.05)]' : 'border-white/5'}`}>
              <span className={`text-[10px] font-black uppercase tracking-widest flex items-center gap-2 ${overdueCt > 0 ? 'text-red-400' : 'text-gray-500'}`}>
                {overdueCt > 0 && <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>}
                Due Now
              </span>
              <p className={`text-2xl font-black font-jakarta ${overdueCt > 0 ? 'text-red-500' : 'text-white'}`}>{overdueCt} <span className={`text-sm ${overdueCt > 0 ? 'text-red-400/50' : 'text-gray-500'}`}>Topics</span></p>
            </div>
          </div>

          {/* Revision Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {sortedQueue.length === 0 ? (
              <div className="col-span-full py-12 text-center border border-dashed border-white/10 rounded-2xl bg-white/5">
                <span className="text-4xl block mb-4 opacity-50">📚</span>
                <p className="text-gray-400 text-sm font-bold">Your revision queue is empty!</p>
                <p className="text-gray-500 text-xs mt-1">Complete courses to add topics to your revision schedule.</p>
              </div>
            ) : (
              sortedQueue.map((session) => {
                const strength = Math.min(100, session.repetitions * 20 + (session.easeFactor - 1.3) * 30);
                return (
                  <div key={session.id} className={`bg-[rgb(var(--bg-card))] border ${session.liveStatus === 'overdue' ? 'border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)]' : session.liveStatus === 'due' ? 'border-orange-500/30 shadow-[0_0_15px_rgba(249,115,22,0.1)]' : 'border-white/5 hover:border-white/10 hover:-translate-y-1'} rounded-2xl p-5 flex flex-col transition-all group relative overflow-hidden`}>
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded bg-white/5 text-gray-400 border border-white/10">{session.subject}</span>
                      <span className="text-[9px] font-black text-brand bg-brand/10 border border-brand/20 px-2 py-1 rounded shadow-sm">Phase {session.phase}</span>
                    </div>
                    <h3 className="text-base font-bold text-white mb-2 leading-tight">{session.title}</h3>

                    {/* Memory Strength Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Memory</span>
                        <span className={`text-[9px] font-black ${strength > 60 ? 'text-[#22c55e]' : strength > 30 ? 'text-orange-400' : 'text-red-400'}`}>{Math.round(strength)}%</span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-700 ${strength > 60 ? 'bg-[#22c55e]' : strength > 30 ? 'bg-orange-400' : 'bg-red-400'}`} style={{ width: `${strength}%` }} />
                      </div>
                    </div>

                    <p className={`text-xs font-bold mb-4 flex items-center gap-1.5 ${session.liveStatus === 'overdue' ? 'text-red-500' : session.liveStatus === 'due' ? 'text-orange-400' : 'text-gray-500'}`}>
                      {session.liveStatus === 'overdue' ? '⚠️ Overdue! Review now' : session.liveStatus === 'due' ? '🔔 Due today' : `📅 ${session.dueDate}`}
                    </p>

                    <button onClick={() => handleStartRevision(session)} className={`w-full mt-auto py-2.5 rounded-xl text-xs font-bold transition-all shadow-md ${session.liveStatus === 'overdue' ? 'bg-red-500 text-white hover:bg-red-600 shadow-[0_0_15px_rgba(239,68,68,0.4)]' : session.liveStatus === 'due' ? 'bg-orange-500 text-white hover:bg-orange-600 shadow-[0_0_15px_rgba(249,115,22,0.4)]' : 'bg-white text-black hover:bg-brand hover:text-white group-hover:shadow-[0_0_15px_rgba(var(--brand-rgb),0.3)]'}`}>
                      Start Review Quiz (+{session.reward * 2} PTS on pass)
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {/* ── HIGH-STAKES QUIZ VIEW ── */}
      {revisionView === 'quiz' && selectedRevision && quizQuestions.length > 0 && (() => {
        const q = quizQuestions[qIdx];
        return (
          <div className="fixed inset-0 bg-[rgb(var(--bg-main))] z-50 flex flex-col animate-[slide-up-fade_0.3s_ease-out]">
            {/* Anti-cheat warning overlay */}
            {showTabWarning && (
              <div className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-modal">
                <div className="bg-[rgb(var(--bg-card))] border-2 border-red-500/50 rounded-2xl p-8 max-w-md text-center shadow-[0_0_60px_rgba(239,68,68,0.3)]">
                  <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
                    <span className="text-3xl">🚨</span>
                  </div>
                  <h3 className="text-xl font-black text-red-400 mb-2">
                    {tabWarnings >= 2 ? 'POINTS DEDUCTED!' : 'WARNING: Tab Switch Detected!'}
                  </h3>
                  <p className="text-sm text-gray-400 mb-6">
                    {tabWarnings >= 2 
                      ? '-25 V-Rewards deducted. Further tab switches will continue to deduct points. Stay on this page!'
                      : 'Switching tabs during a quiz is not allowed. This is your first warning. Next offense will deduct 25 V-Rewards.'}
                  </p>
                  <button onClick={() => setShowTabWarning(false)} className="px-8 py-3 bg-red-500 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-red-600 transition-all">
                    I Understand, Continue
                  </button>
                </div>
              </div>
            )}

            {/* Header */}
            <div className="h-16 border-b border-white/10 bg-[rgb(var(--bg-card))] flex items-center justify-between px-6 shrink-0">
              <div className="flex items-center gap-3">
                <span className="text-[10px] font-black text-brand uppercase tracking-widest">Revision Quiz</span>
                <span className="text-[10px] font-bold text-gray-500">· {selectedRevision.title}</span>
              </div>
              <div className="flex items-center gap-4">
                {/* Timers */}
                <div className="flex items-center gap-2">
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-black bg-white/5 border border-white/10 text-gray-400`}>
                    <span className="text-[10px] uppercase opacity-50">Global</span> {Math.floor(globalTimer / 60)}:{(globalTimer % 60).toString().padStart(2, '0')}
                  </div>
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-black ${
                    questionTimer <= 10 
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse' 
                      : 'bg-brand/10 text-brand border border-brand/30'
                  }`}>
                    <span className="text-[10px] uppercase opacity-50">Question</span> {questionTimer}s
                  </div>
                </div>
                {tabWarnings > 0 && (
                  <span className="text-[9px] font-black text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-1 rounded">
                    ⚠️ {tabWarnings} warning{tabWarnings > 1 ? 's' : ''}
                  </span>
                )}
                {!quizSubmitted && (
                  <button onClick={() => { setRevisionView('list'); }} className="text-[10px] font-bold text-gray-500 border border-white/10 px-4 py-2 rounded-lg hover:text-red-400 transition-all uppercase tracking-widest">Abort</button>
                )}
              </div>
            </div>

            {!quizSubmitted ? (
              <div className="flex-1 flex flex-col p-6 max-w-3xl mx-auto w-full">
                {/* Progress dots — no clicking allowed */}
                <div className="flex gap-1.5 mb-8 flex-wrap">
                  {quizQuestions.map((_, i) => (
                    <div key={i} className={`w-7 h-7 rounded-lg text-[10px] font-black flex items-center justify-center ${
                      i === qIdx ? 'bg-brand text-white shadow-[0_0_10px_rgba(var(--brand-rgb),0.5)]' 
                      : answers[i] !== undefined ? 'bg-brand/20 text-brand border border-brand/30' 
                      : 'bg-white/5 text-gray-500'
                    }`}>{i + 1}</div>
                  ))}
                </div>
                
                <p className="text-[10px] font-black text-brand uppercase tracking-[0.3em] mb-3">Question {qIdx + 1} of {quizQuestions.length}</p>
                <h2 className="text-xl md:text-2xl font-black text-white mb-8 leading-snug flex-shrink-0">{q.q}</h2>
                
                <div className="space-y-3 flex-1">
                  {q.opts.map((opt, i) => (
                    <button key={i} onClick={() => handleAnswerAndAdvance(i)} className={`w-full text-left p-4 rounded-2xl font-bold text-sm transition-all flex items-center gap-4 ${
                      answers[qIdx] === i 
                        ? 'bg-brand/20 border-2 border-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.2)]' 
                        : 'bg-[rgb(var(--bg-card))] border border-white/10 text-white hover:border-brand/50 hover:bg-brand/5'
                    }`}>
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-black ${
                        answers[qIdx] === i ? 'bg-brand text-white' : 'bg-white/5 text-gray-500'
                      }`}>{['A', 'B', 'C', 'D'][i]}</span>
                      {opt}
                    </button>
                  ))}
                </div>

                <div className="flex justify-between items-center pt-6 border-t border-white/5 mt-6">
                  <span className="text-xs text-gray-500 font-bold">{Object.keys(answers).length} / {quizQuestions.length} answered</span>
                  <span className="text-[9px] text-gray-600 font-bold uppercase tracking-widest">No going back — answer locks in</span>
                </div>
              </div>
            ) : (
              /* ── QUIZ RESULT ── */
              <div className="flex-1 flex flex-col items-center justify-center p-6 max-w-xl mx-auto w-full text-center gap-6">
                <div className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl shadow-2xl ${quizScore >= 7 ? 'bg-[#22c55e]/20 border-2 border-[#22c55e] shadow-[0_0_40px_rgba(34,197,94,0.3)]' : 'bg-red-500/20 border-2 border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.3)]'}`}>
                  {quizScore >= 7 ? '🏆' : '😔'}
                </div>
                <div>
                  <p className={`text-4xl font-black font-jakarta mb-2 ${quizScore >= 7 ? 'text-[#22c55e]' : 'text-red-500'}`}>{quizScore} <span className="text-2xl text-gray-500">/ 10</span></p>
                  <h2 className="text-2xl font-black text-white mb-2">{quizScore >= 7 ? 'Revision Passed! 🏆' : 'Not Passed — Review Material'}</h2>
                  <p className="text-sm text-gray-400">{quizScore >= 7 ? `You scored ${quizScore}/10. +${selectedRevision.reward * 2} V-Rewards (2× bonus) earned!` : `You need at least 7/10 to pass. You scored ${quizScore}/10. Review the course material and try again.`}</p>
                </div>
                {quizScore >= 7 && (
                  <div className="w-full bg-yellow-500/5 border border-yellow-500/20 rounded-2xl p-4 flex items-center gap-4">
                    <span className="text-2xl">💰</span>
                    <div className="text-left">
                      <p className="text-sm font-black text-yellow-400">Double Points Earned!</p>
                      <p className="text-xs text-gray-500 mt-0.5">+{selectedRevision.reward * 2} V-Rewards (2× revision bonus)</p>
                    </div>
                  </div>
                )}
                <button onClick={() => { setRevisionView('list'); setSelectedRevision(null); }} className="w-full py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.4)] hover:opacity-90 transition-all">
                  Back to Revisions
                </button>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};