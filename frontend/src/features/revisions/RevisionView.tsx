import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserStore } from '../../store/userStore';
import { 
  Clock, ShieldCheck, Trophy, 
  AlertTriangle, Brain, RefreshCcw, CheckCircle2, Loader2 
} from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { supabase } from '../../lib/supabase';
import { generateQuizFromContent, type GeneratedQuestion } from '../../lib/quizGenerator';

type RevisionItem = {
  id: string;
  unit_id: string;
  unit_name: string;
  due_date: string;
  day_num: 1 | 3 | 7;
  completed: boolean;
  score: number | null;
  created_at: string;
  course_id?: string;
};

const REWARD_MAP = { 1: 150, 3: 250, 7: 450 } as const;

// Fallback questions if AI generation fails
const FALLBACK_QUIZ = [
  { q: 'Which study approach best strengthens retention?', opts: ['Passive rereading', 'Spaced retrieval', 'Skipping revision', 'Only watching videos'], ans: 1 },
  { q: 'A 7/10 revision score means:', opts: ['Pass', 'Fail', 'Penalty', 'Refund'], ans: 0 },
  { q: 'Revision day 7 gives the highest bonus because it measures:', opts: ['Speed only', 'Longer-term recall', 'Ad engagement', 'Leaderboard rank'], ans: 1 },
  { q: 'Switching tabs during revision affects:', opts: ['Integrity', 'Theme', 'Font size', 'Course catalog'], ans: 0 },
  { q: 'Revision flow should update streak on:', opts: ['Every open', 'Pass or completion event', 'Only login', 'Never'], ans: 1 },
  { q: 'Day 1 revision is designed to:', opts: ['Replace the main quiz', 'Reinforce fresh memory', 'Trigger logout', 'Reset streak'], ans: 1 },
];

function daysOverdue(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  return Math.max(0, Math.floor(diff / 86400000));
}

export function RevisionView() {
  const store = useUserStore();
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeRevision, setActiveRevision] = useState<RevisionItem | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [sessionTimer, setSessionTimer] = useState(600);
  // Submitting state removed since it's handled implicitly or not visualized
  const [result, setResult] = useState<{ score: number; points: number; passed: boolean } | null>(null);
  
  // AI Quiz State
  const [aiQuestions, setAiQuestions] = useState<GeneratedQuestion[]>([]);
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [quizGenError, setQuizGenError] = useState<string | null>(null);

  useEffect(() => {
    void loadRevisions();

    // ✅ MISSION: V2 REAL-TIME SYNC (SAFE VERSION)
    let channel: any = null;

    const initRealtime = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const userId = session?.user?.id;

        if (!userId) return;

        // Use a unique channel ID to avoid collisions during re-renders
        const channelId = `revisions_sync_${userId}_${Math.random().toString(36).substr(2, 5)}`;
        
        channel = supabase.channel(channelId)
          .on(
            'postgres_changes',
            { 
              event: '*', 
              schema: 'public', 
              table: 'revisions', 
              filter: `user_id=eq.${userId}` 
            },
            () => {
              console.log("🔄 Real-time update: Revisions list changed.");
              void loadRevisions();
            }
          )
          .subscribe((status) => {
             if (status === 'SUBSCRIBED') {
               console.log("📡 Revisions sync active.");
             }
          });
      } catch (err) {
        console.error("❌ Real-time init failed:", err);
      }
    };

    initRealtime();

    return () => {
      if (channel) {
        console.log("🔌 Cleaning up revisions channel...");
        supabase.removeChannel(channel);
      }
    };
  }, []);

  useEffect(() => {
    if (activeRevision && !result && sessionTimer > 0 && !isGeneratingQuiz) {
      const timer = setInterval(() => setSessionTimer(prev => prev - 1), 1000);
      return () => clearInterval(timer);
    } else if (sessionTimer === 0 && activeRevision && !result && !isGeneratingQuiz) {
      void submitRevision(answers);
    }
  }, [activeRevision, result, sessionTimer, isGeneratingQuiz]);

  const loadRevisions = async () => {
    try {
      setIsLoading(true);
      const payload = await apiRequest<{ revisions: RevisionItem[] }>('/api/study/revisions');
      setRevisions(payload.revisions);
    } catch {
      setRevisions([]);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Start a revision: fetch course content and generate AI quiz
   */
  const startRevision = async (revision: RevisionItem) => {
    setActiveRevision(revision);
    setQuestionIndex(0);
    setAnswers([]);
    setSessionTimer(600);
    setResult(null);
    setQuizGenError(null);
    setIsGeneratingQuiz(true);

    try {
      // Try to fetch the original course content from Supabase
      let courseContent = '';
      
      if (revision.course_id) {
        const { data } = await supabase
          .from('courses')
          .select('subject, units(*)')
          .eq('id', revision.course_id)
          .single();
        
        if (data?.units && Array.isArray(data.units)) {
          console.log("✅ Fetching content from V2 Units for revision...");
          courseContent = data.units
            .map((u: any) => `${u.title}\n${u.content_markdown || ''}`)
            .join('\n\n');
        } else if ((data as any)?.content?.modules) {
          // Legacy V1 Fallback
          const modules = (data as any).content.modules;
          courseContent = modules.map((m: any) => `${m.title}\n${m.content || m.summary || ''}`).join('\n\n');
        }
      }

      if (courseContent.length > 100) {
        // Generate AI-powered adaptive quiz
        const questions = await generateQuizFromContent(
          courseContent,
          10,
          revision.day_num >= 7 ? 'tricky' : revision.day_num >= 3 ? 'hard' : 'medium',
          {
            isRevision: true,
            dayNum: revision.day_num,
            previousCorrect: [], // Could be populated from past quiz_attempts
          }
        );

        if (questions.length >= 5) {
          setAiQuestions(questions);
          setIsGeneratingQuiz(false);
          return;
        }
      }

      // Fallback: no course content found, use static questions
      setAiQuestions([]);
      setIsGeneratingQuiz(false);
    } catch (err: any) {
      console.warn('AI quiz generation failed, using fallback:', err);
      setQuizGenError('AI unavailable — using standard quiz.');
      setAiQuestions([]);
      setIsGeneratingQuiz(false);
    }
  };

  /**
   * Get current question (AI-generated or fallback)
   */
  const getCurrentQuestion = () => {
    if (aiQuestions.length > 0 && questionIndex < aiQuestions.length) {
      const q = aiQuestions[questionIndex];
      return {
        question: q.question,
        options: q.options,
        correctIndex: q.options.indexOf(q.correct_answer),
      };
    }
    // Fallback to static quiz bank
    const fb = FALLBACK_QUIZ[questionIndex % FALLBACK_QUIZ.length];
    return {
      question: fb.q,
      options: fb.opts,
      correctIndex: fb.ans,
    };
  };

  const submitRevision = async (nextAnswers: number[]) => {
    if (!activeRevision) return;
    
    // Score based on whether we used AI or fallback questions
    let score = 0;
    for (let i = 0; i < nextAnswers.length; i++) {
      if (aiQuestions.length > 0 && i < aiQuestions.length) {
        if (aiQuestions[i].options[nextAnswers[i]] === aiQuestions[i].correct_answer) score++;
      } else {
        const fb = FALLBACK_QUIZ[i % FALLBACK_QUIZ.length];
        if (nextAnswers[i] === fb.ans) score++;
      }
    }
    
    const passed = score >= 7;
    const reward = passed ? REWARD_MAP[activeRevision.day_num] : 0;
    
    setResult({ score, points: reward, passed });
    if (passed) {
      store.addPoints(reward);
      store.updateLaiScores(prev => ({ ...prev, retention: Math.min(100, prev.retention + 10) }));
      store.addNotification({ title: 'Revision Passed!', message: `Earned ${reward} V-Coins for Day ${activeRevision.day_num} recall.`, type: 'success' });
    } else {
      store.addNotification({ title: 'Revision Failed', message: 'Score below 7/10. Points not awarded.', type: 'error' });
    }
  };

  const answerQuestion = (index: number) => {
    const nextAnswers = [...answers, index];
    setAnswers(nextAnswers);
    if (questionIndex < 9) {
      setQuestionIndex(prev => prev + 1);
    } else {
      void submitRevision(nextAnswers);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-brand/20 border-t-brand rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <AnimatePresence mode="wait">
        {!activeRevision ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}>
            <div className="mb-12">
               <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/30 text-[10px] font-black uppercase tracking-widest text-brand mb-4">
                  <Brain className="w-3 h-3" /> Spaced Repetition Engine
               </div>
               <h1 className="text-4xl font-black font-jakarta tracking-tighter italic uppercase mb-2">Revision Queue</h1>
               <p className="text-gray-500 font-bold uppercase tracking-widest text-xs">Day 1, 3, AND 7 active recall tasks</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {revisions.map(rev => {
                 const overdue = daysOverdue(rev.due_date);
                 return (
                   <div key={rev.id} className="glass-card rounded-[2rem] p-8 group hover:border-brand/40 transition-all cursor-default">
                      <div className="flex justify-between items-start mb-6">
                         <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${rev.day_num === 7 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-brand/10 text-brand'}`}>
                            <Trophy className="w-6 h-6" />
                         </div>
                         <div className="text-right">
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Protocol Reward</p>
                            <p className="text-sm font-black text-white italic">+{REWARD_MAP[rev.day_num]} V</p>
                         </div>
                      </div>
                      <h3 className="text-xl font-black font-jakarta mb-2">{rev.unit_name}</h3>
                      <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-6 italic">Day {rev.day_num} Validation</p>
                      
                      <div className="flex items-center justify-between mt-auto">
                         <span className={`text-[10px] font-black px-2 py-1 rounded-md ${overdue > 0 ? 'bg-red-500/10 text-red-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                           {overdue > 0 ? `OVERDUE ${overdue}D` : 'STATUS: READY'}
                         </span>
                         <button 
                           onClick={() => startRevision(rev)}
                           className="h-10 px-4 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-brand hover:border-brand hover:text-white transition-all"
                         >
                           Initiate →
                         </button>
                      </div>
                   </div>
                 );
               })}
               {revisions.length === 0 && (
                 <div className="col-span-full py-20 text-center border-2 border-dashed border-white/5 rounded-[3rem]">
                    <p className="text-gray-600 font-black uppercase tracking-widest text-sm">No revisions scheduled. Complete units to populate queue.</p>
                 </div>
               )}
            </div>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="fixed inset-0 bg-[#050505] z-50 p-6 flex items-center justify-center overflow-auto">
             <div className="max-w-4xl w-full">
                {!result ? (
                   <div className="glass-card rounded-[3rem] p-12 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-full h-1 bg-brand/30" />
                      
                      {/* Header */}
                      <div className="flex items-center justify-between mb-12">
                         <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-white/5 rounded-2xl flex items-center justify-center">
                               <RefreshCcw className="w-6 h-6 text-brand" />
                            </div>
                            <div>
                               <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                                 {aiQuestions.length > 0 ? '🧠 AI-Adaptive Revision' : 'High-Stakes Revision'}
                               </p>
                               <p className="text-xl font-black text-white italic">{activeRevision.unit_name}</p>
                            </div>
                         </div>
                         <div className="flex items-center gap-4">
                            <div className="text-right">
                               <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Time Constraint</p>
                               <p className={`text-xl font-black font-mono tracking-tight ${sessionTimer < 60 ? 'text-red-500' : 'text-white'}`}>
                                 {Math.floor(sessionTimer / 60)}:{(sessionTimer % 60).toString().padStart(2, '0')}
                               </p>
                            </div>
                            <Clock className={`w-6 h-6 ${sessionTimer < 60 ? 'text-red-500 animate-pulse' : 'text-gray-500'}`} />
                         </div>
                      </div>

                      {/* Content */}
                      {isGeneratingQuiz ? (
                        <div className="min-h-[300px] flex flex-col items-center justify-center gap-6">
                          <div className="w-16 h-16 rounded-full bg-brand/10 flex items-center justify-center">
                            <Loader2 className="w-8 h-8 text-brand animate-spin" />
                          </div>
                          <div className="text-center">
                            <p className="text-lg font-black text-white mb-2">Generating Adaptive Quiz...</p>
                            <p className="text-xs text-gray-500">AI is crafting Day {activeRevision.day_num} difficulty questions from your course content</p>
                          </div>
                        </div>
                      ) : (() => {
                        const currentQ = getCurrentQuestion();
                        return (
                          <div className="min-h-[300px] flex flex-col justify-center">
                            {quizGenError && (
                              <p className="text-[10px] font-bold text-amber-400 mb-2">{quizGenError}</p>
                            )}
                            {aiQuestions.length > 0 && (
                              <p className="text-[10px] font-bold text-emerald-400 mb-2">
                                🧠 AI-Generated • Day {activeRevision.day_num} Difficulty
                              </p>
                            )}
                            <p className="text-[10px] font-black text-brand uppercase tracking-[0.3em] mb-4">Challenge Matrix {questionIndex + 1}/10</p>
                            <h2 className="text-2xl md:text-4xl font-black font-jakarta tracking-tighter italic mb-12 leading-tight">
                              {currentQ.question}
                            </h2>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                               {currentQ.options.map((opt, i) => (
                                  <button 
                                    key={i} 
                                    onClick={() => answerQuestion(i)}
                                    className="h-20 px-8 text-left rounded-2xl border border-white/10 bg-white/5 hover:border-brand/50 hover:bg-brand/5 transition-all group"
                                  >
                                     <span className="text-sm font-black italic text-gray-400 group-hover:text-white transition-colors">{opt}</span>
                                  </button>
                               ))}
                            </div>
                          </div>
                        );
                      })()}

                      <div className="mt-12 pt-8 border-t border-white/5 text-center">
                         <p className="text-[9px] font-black text-gray-600 uppercase tracking-widest flex items-center justify-center gap-2">
                           <ShieldCheck className="w-3 h-3" /> {aiQuestions.length > 0 ? 'AI-Powered Adaptive Assessment' : 'Anti-Cheat Protocol 4.0 Active'}
                         </p>
                      </div>
                   </div>
                ) : (
                   <div className="glass-card rounded-[3rem] p-16 text-center transform shadow-2xl transition-all">
                      <div className={`w-24 h-24 rounded-full mx-auto flex items-center justify-center mb-8 ${result.passed ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-500'}`}>
                         {result.passed ? <CheckCircle2 className="w-12 h-12" /> : <AlertTriangle className="w-12 h-12" />}
                      </div>
                      <h2 className="text-5xl font-black font-jakarta mb-4 italic uppercase tracking-tighter">
                        {result.passed ? 'Retention Verified' : 'Protocol Failed'}
                      </h2>
                      <p className="text-gray-500 font-bold uppercase tracking-widest text-xs mb-10">
                        Accuracy score: <span className="text-white">{result.score}/10</span> 
                        {result.passed ? ' (Pass Condition Met)' : ' (Min 7/10 Required)'}
                      </p>

                      <div className="grid grid-cols-2 gap-6 mb-12 max-w-sm mx-auto">
                         <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Pass Rank</p>
                            <p className="text-2xl font-black text-white italic">{Math.round(result.score * 10)}%</p>
                         </div>
                         <div className={`p-6 rounded-3xl border ${result.passed ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-white/5 border-white/10'}`}>
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Rewards</p>
                            <p className={`text-2xl font-black italic ${result.passed ? 'text-emerald-400' : 'text-gray-500'}`}>+{result.points}</p>
                         </div>
                      </div>

                      <button 
                        onClick={() => { setActiveRevision(null); setResult(null); }}
                        className="h-16 px-10 bg-brand rounded-2xl font-black text-white hover:scale-105 active:scale-95 transition-all shadow-xl shadow-brand/20 uppercase tracking-widest text-xs"
                      >
                         Secure & Finish →
                      </button>
                   </div>
                )}
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
