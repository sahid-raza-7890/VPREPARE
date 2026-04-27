import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { CircularProgress } from '../../components/CircularProgress';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { calculateLAI, getRewardCoins } from '../../lib/lai-calculator';
import { Clock, CheckCircle, XCircle, ShieldAlert, Zap, AlertTriangle } from 'lucide-react';
import { useUserStore } from '../../store/userStore';

interface Question {
  id: string;
  question: string;
  options: string[];
  correct_answer: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

interface QuizEngineProps {
  sessionId: string;
  onComplete: () => void;
}

export const QuizEngine: React.FC<QuizEngineProps> = ({ sessionId, onComplete }) => {
  const { profile } = useAuth();
  const store = useUserStore();
  
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [answers, setAnswers] = useState<
    Array<{ questionId: string; answer: string; correct: boolean; time: number }>
  >([]);
  
  const [questionStartTime, setQuestionStartTime] = useState(Date.now());
  const [timeLeft, setTimeLeft] = useState(30);
  const [showResult, setShowResult] = useState(false);
  const [finalLAI, setFinalLAI] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Anti-Cheat State
  const [cheatDetected, setCheatDetected] = useState(false);
  const [cheatPenaltyApplied, setCheatPenaltyApplied] = useState(false);

  useEffect(() => {
    loadQuestions();
  }, []);

  // IP Integrity Monitoring (Tab Switching)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden' && !showResult) {
        setCheatDetected(true);
        applyCheatPenalty();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [showResult]);

  const applyCheatPenalty = () => {
    if (cheatPenaltyApplied) return;
    setCheatPenaltyApplied(true);
    
    // Deduct 50 coins instantly
    store.deductPoints(50);
    
    // Drop consistency score
    store.updateLaiScores((prev: any) => ({
      ...prev,
      consistency: Math.max(0, prev.consistency - 5)
    }));

    store.addNotification({
      title: 'INTEGRITY VIOLATION',
      message: 'Tab-switching detected during quiz. 50 V-Coins deducted.',
      type: 'error'
    });
  };

  useEffect(() => {
    if (questions.length > 0 && currentQuestionIndex < questions.length && !showResult) {
      setQuestionStartTime(Date.now());
      setTimeLeft(30);
      setSelectedAnswer(null);
    }
  }, [currentQuestionIndex, questions]);

  useEffect(() => {
    if (timeLeft > 0 && !showResult && currentQuestionIndex < questions.length) {
      const timer = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !selectedAnswer && !showResult) {
      handleAnswer(''); // Auto-submit on timeout
    }
  }, [timeLeft, showResult, currentQuestionIndex, selectedAnswer]);

  const loadQuestions = async () => {
    const { data: sessionData } = await supabase
      .from('study_sessions')
      .select('course_id')
      .eq('id', sessionId)
      .single();

    if (sessionData) {
      // 1. Try legacy 'questions' table first
      let { data, error } = await supabase
        .from('questions')
        .select('*')
        .eq('course_id', sessionData.course_id);

      // 2. If empty or error, try the new 'question_banks' table
      if ((!data || data.length === 0) || error) {
        console.log('[QuizEngine] No legacy questions found. Attempting question_banks...');
        const { data: bankData } = await supabase
          .from('question_banks')
          .select('*')
          .eq('course_id', sessionData.course_id);
        
        if (bankData && bankData.length > 0) {
          data = bankData.map(q => ({
            id: q.id,
            question: q.question_text || q.question,
            options: q.options,
            correct_answer: q.correct_answer,
            difficulty: q.difficulty
          })) as any;
        }
      }

      if (data && data.length > 0) {
        const shuffled = data.sort(() => Math.random() - 0.5).slice(0, 10);
        setQuestions(shuffled);
      }
    }
    setLoading(false);
  };

  const handleAnswer = async (answer: string) => {
    if (selectedAnswer !== null) return;

    const timeTaken = Math.floor((Date.now() - questionStartTime) / 1000);
    const currentQuestion = questions[currentQuestionIndex];
    const isCorrect = answer === currentQuestion.correct_answer;

    setSelectedAnswer(answer);

    const newAnswer = {
      questionId: currentQuestion.id,
      answer,
      correct: isCorrect,
      time: timeTaken,
    };

    const updatedAnswers = [...answers, newAnswer];
    setAnswers(updatedAnswers);

    // Background sync to Supabase
    if (profile) {
      supabase.from('quiz_attempts').insert({
        user_id: profile.id,
        session_id: sessionId,
        question_id: currentQuestion.id,
        user_answer: answer,
        is_correct: isCorrect,
        time_taken: timeTaken,
      }).then();
    }

    setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
      } else {
        completeQuiz(updatedAnswers);
      }
    }, 1000);
  };

  const completeQuiz = async (finalAnswers: typeof answers) => {
    const correctCount = finalAnswers.filter((a) => a.correct).length;
    const quizScore = correctCount;

    const { data: sessionData } = await supabase
      .from('study_sessions')
      .select('expected_sec, scroll_depth, tab_switches')
      .eq('id', sessionId)
      .single();

    const lai = calculateLAI({
      quizScore,
      timeSpentSec: finalAnswers.reduce((sum, a) => sum + a.time, 0),
      expectedSec: sessionData?.expected_sec || 600,
      scrollDepth: sessionData?.scroll_depth || 100,
      tabSwitches: cheatDetected ? (sessionData?.tab_switches || 0) + 1 : (sessionData?.tab_switches || 0),
    });

    setFinalLAI(lai);

    await supabase
      .from('study_sessions')
      .update({
        quiz_score: quizScore,
        lai_score: lai,
        completed: true,
        end_time: new Date().toISOString(),
      })
      .eq('id', sessionId);

    const scorePct = (quizScore / finalAnswers.length) * 100;
    store.markModuleComplete({ id: sessionId, title: 'Quiz Session' }, scorePct);
    
    setShowResult(true);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-[#050505] flex items-center justify-center z-[100]">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-brand/20 border-t-brand rounded-full animate-spin mx-auto mb-6"></div>
          <p className="font-black text-xs uppercase tracking-[0.2em] text-gray-500 italic animate-pulse">Initializing Security Protocol...</p>
        </div>
      </div>
    );
  }

  if (showResult) {
    const correctCount = answers.filter((a) => a.correct).length;
    const coins = getRewardCoins(finalLAI);

    return (
      <div className="fixed inset-0 bg-[#050505]/95 backdrop-blur-3xl flex items-center justify-center z-[100] p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full"
        >
          <div className="glass-card rounded-[3rem] p-12 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand/10 blur-[100px] pointer-events-none" />
            
            <h1 className="text-4xl font-black font-jakarta mb-8 italic uppercase tracking-tighter">Evaluation Complete</h1>
            
            <div className="flex justify-center mb-10">
               <CircularProgress value={finalLAI} size={240} strokeWidth={12} color="var(--brand)" />
            </div>

            <div className="grid grid-cols-2 gap-6 mb-10">
              <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                <p className="text-[10px] font-black uppercase text-gray-500 tracking-widest mb-1">Pass Ratio</p>
                <p className="text-3xl font-black text-white italic">{correctCount}/{questions.length}</p>
              </div>
              <div className="p-6 rounded-3xl bg-brand/5 border border-brand/20">
                <p className="text-[10px] font-black uppercase text-brand tracking-widest mb-1">Rewards Credited</p>
                <p className="text-3xl font-black text-brand italic">+{coins} V</p>
              </div>
            </div>

            <button 
              onClick={onComplete}
              className="w-full h-16 bg-brand rounded-2xl font-black text-white hover:scale-[1.02] transition-all shadow-[0_8px_32px_rgba(var(--brand-rgb),0.3)]"
            >
              CONTINUE OPERATING
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="fixed inset-0 bg-[#050505] z-[100] p-4 flex flex-col md:p-8">
      {/* Integrity Overlay */}
      <AnimatePresence>
        {cheatDetected && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-red-950/80 backdrop-blur-md z-[110] flex items-center justify-center p-8"
          >
            <div className="max-w-md text-center">
              <ShieldAlert className="w-20 h-20 text-red-500 mx-auto mb-6 animate-bounce" />
              <h2 className="text-3xl font-black text-white font-jakarta italic uppercase mb-4 tracking-tighter">Integrity Violation</h2>
              <p className="text-red-200/80 font-bold text-sm mb-8 leading-relaxed">
                Tab-switching or minimization detected. <br />
                A penalty of <span className="text-white">50 V-Coins</span> has been instantly deducted from your vault. Your LAI has been flagged.
              </p>
              <button 
                onClick={() => setCheatDetected(false)}
                className="px-8 py-4 bg-white text-black rounded-xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-transform"
              >
                Acknowledge & Continue
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="max-w-4xl mx-auto w-full flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand/20 rounded-xl flex items-center justify-center">
             <Zap className="w-5 h-5 text-brand" />
          </div>
          <div>
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Protocol Active</p>
            <p className="text-sm font-bold text-white italic">Validation Quiz</p>
          </div>
        </div>

        <div className="flex items-center gap-6">
           <div className="hidden md:flex flex-col items-end">
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Question Matrix</p>
              <p className="text-sm font-bold text-white italic">{currentQuestionIndex + 1} / {questions.length}</p>
           </div>
           <div className={`h-12 w-12 rounded-xl flex items-center justify-center border ${timeLeft < 10 ? 'border-red-500/50 bg-red-500/10' : 'border-white/10 bg-white/5'}`}>
              <span className={`text-xl font-black font-mono tracking-tighter ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
                {timeLeft.toString().padStart(2, '0')}
              </span>
           </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="max-w-4xl mx-auto w-full h-1 bg-white/5 rounded-full mb-12 overflow-hidden">
        <motion.div 
          className="h-full bg-brand"
          initial={{ width: 0 }}
          animate={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Questions Area */}
      <div className="max-w-3xl mx-auto w-full flex-1 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestionIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <div className="mb-8">
               <span className="text-[10px] font-black uppercase text-brand tracking-[0.3em] mb-4 block">Question Analysis</span>
               <h2 className="text-3xl md:text-5xl font-black font-jakarta tracking-tighter leading-tight italic">
                 {currentQuestion.question}
               </h2>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {(Array.isArray(currentQuestion.options) 
                  ? currentQuestion.options 
                  : Object.values(currentQuestion.options)
                ).map((option, index) => {
                const isSelected = selectedAnswer === option;
                // If correct_answer is "A", "B", etc., map it to the actual text if options is an object
                const actualCorrectAnswer = !Array.isArray(currentQuestion.options) && currentQuestion.correct_answer.length === 1
                  ? (currentQuestion.options as any)[currentQuestion.correct_answer]
                  : currentQuestion.correct_answer;
                  
                const isCorrect = option === actualCorrectAnswer;
                const showFeedback = selectedAnswer !== null;

                return (
                  <button
                    key={index}
                    onClick={() => handleAnswer(option)}
                    disabled={selectedAnswer !== null}
                    className={`group w-full p-6 h-20 rounded-2xl text-left transition-all relative overflow-hidden border-2 ${
                      showFeedback
                        ? isCorrect
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : isSelected
                          ? 'border-red-500/50 bg-red-500/10'
                          : 'border-white/5 bg-white/5 opacity-50'
                        : 'border-white/10 bg-white/5 hover:border-brand/40 hover:bg-brand/5'
                    }`}
                  >
                    <div className="relative z-10 flex items-center justify-between">
                      <span className="text-lg font-bold italic tracking-tight">{option}</span>
                      {showFeedback && isCorrect && <CheckCircle className="w-6 h-6 text-emerald-500" />}
                      {showFeedback && isSelected && !isCorrect && <XCircle className="w-6 h-6 text-red-500" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="max-w-4xl mx-auto w-full py-8 text-center">
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center justify-center gap-2">
             <Zap className="w-3 h-3" />
             AI-Powered Proctoring Active
          </p>
      </div>
    </div>
  );
};
