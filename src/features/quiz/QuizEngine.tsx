import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { CircularProgress } from '../../components/CircularProgress';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { calculateQuizScore, calculateLAI, getRewardCoins } from '../../lib/lai-calculator';
import { Clock, CheckCircle, XCircle } from 'lucide-react';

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

  useEffect(() => {
    loadQuestions();
  }, []);

  useEffect(() => {
    if (questions.length > 0 && currentQuestionIndex < questions.length && !showResult) {
      setQuestionStartTime(Date.now());
      setTimeLeft(30);
      setSelectedAnswer(null);
    }
  }, [currentQuestionIndex, questions]);

  useEffect(() => {
    if (timeLeft > 0 && !showResult && currentQuestionIndex < questions.length) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !selectedAnswer) {
      handleAnswer('');
    }
  }, [timeLeft, showResult, currentQuestionIndex, selectedAnswer]);

  const loadQuestions = async () => {
    const { data: sessionData } = await supabase
      .from('study_sessions')
      .select('course_id')
      .eq('id', sessionId)
      .single();

    if (sessionData) {
      const { data } = await supabase
        .from('questions')
        .select('*')
        .eq('course_id', sessionData.course_id)
        .limit(10);

      if (data) {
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

    if (profile) {
      await supabase.from('quiz_attempts').insert({
        user_id: profile.id,
        session_id: sessionId,
        question_id: currentQuestion.id,
        user_answer: answer,
        is_correct: isCorrect,
        time_taken: timeTaken,
      });
    }

    setTimeout(() => {
      if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(currentQuestionIndex + 1);
      } else {
        completeQuiz(updatedAnswers);
      }
    }, 1500);
  };

  const completeQuiz = async (finalAnswers: typeof answers) => {
    const correctCount = finalAnswers.filter((a) => a.correct).length;
    const avgTime = finalAnswers.reduce((sum, a) => sum + a.time, 0) / finalAnswers.length;

    const quizScore = calculateQuizScore({
      correctAnswers: correctCount,
      totalQuestions: questions.length,
      averageTime: avgTime,
      difficulty: 'medium',
    });

    const { data: sessionData } = await supabase
      .from('study_sessions')
      .select('engagement_score')
      .eq('id', sessionId)
      .single();

    const engagementScore = sessionData?.engagement_score || 0;

    const lai = calculateLAI({
      engagement: engagementScore,
      quiz: quizScore,
      consistency: 50,
      retention: 50,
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

    if (profile) {
      const coins = getRewardCoins(lai);
      await supabase
        .from('users')
        .update({
          wallet: profile.wallet + coins,
        })
        .eq('id', profile.id);

      const { data: leaderboardData } = await supabase
        .from('leaderboard')
        .select('total_lai_score')
        .eq('user_id', profile.id)
        .maybeSingle();

      if (leaderboardData) {
        await supabase
          .from('leaderboard')
          .update({
            total_lai_score: leaderboardData.total_lai_score + lai,
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', profile.id);
      }
    }

    setShowResult(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (showResult) {
    const correctCount = answers.filter((a) => a.correct).length;
    const coins = getRewardCoins(finalLAI);

    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-2xl w-full"
        >
          <Card>
            <CardContent className="p-12 text-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <h1 className="text-3xl font-bold mb-8">Quiz Complete!</h1>
                <CircularProgress value={finalLAI} size={240} />

                <div className="grid grid-cols-2 gap-6 mt-8 text-left">
                  <div className="p-4 rounded-lg bg-accent">
                    <p className="text-sm text-muted-foreground">Questions Correct</p>
                    <p className="text-2xl font-bold">
                      {correctCount}/{questions.length}
                    </p>
                  </div>
                  <div className="p-4 rounded-lg bg-accent">
                    <p className="text-sm text-muted-foreground">Coins Earned</p>
                    <p className="text-2xl font-bold text-yellow-500">+{coins}</p>
                  </div>
                </div>

                <Button size="lg" className="w-full mt-8" onClick={onComplete}>
                  Back to Dashboard
                </Button>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-3xl w-full">
        <div className="flex items-center justify-between mb-6">
          <span className="text-sm text-muted-foreground">
            Question {currentQuestionIndex + 1} of {questions.length}
          </span>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            <span className={`text-lg font-bold ${timeLeft < 10 ? 'text-destructive' : ''}`}>
              {timeLeft}s
            </span>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestionIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardContent className="p-8">
                <div className="mb-6">
                  <span
                    className={`text-xs font-semibold uppercase px-2 py-1 rounded ${
                      currentQuestion.difficulty === 'easy'
                        ? 'bg-green-500/20 text-green-400'
                        : currentQuestion.difficulty === 'medium'
                        ? 'bg-yellow-500/20 text-yellow-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {currentQuestion.difficulty}
                  </span>
                </div>

                <h2 className="text-2xl font-bold mb-8">{currentQuestion.question}</h2>

                <div className="space-y-3">
                  {currentQuestion.options.map((option, index) => {
                    const isSelected = selectedAnswer === option;
                    const isCorrect = option === currentQuestion.correct_answer;
                    const showFeedback = selectedAnswer !== null;

                    return (
                      <motion.button
                        key={index}
                        whileHover={{ scale: selectedAnswer ? 1 : 1.02 }}
                        whileTap={{ scale: selectedAnswer ? 1 : 0.98 }}
                        onClick={() => handleAnswer(option)}
                        disabled={selectedAnswer !== null}
                        className={`w-full p-4 rounded-lg text-left transition-all ${
                          showFeedback
                            ? isCorrect
                              ? 'bg-green-500/20 border-2 border-green-500'
                              : isSelected
                              ? 'bg-red-500/20 border-2 border-red-500'
                              : 'bg-accent border border-border opacity-50'
                            : 'bg-accent border border-border hover:border-primary'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{option}</span>
                          {showFeedback && isCorrect && (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          )}
                          {showFeedback && isSelected && !isCorrect && (
                            <XCircle className="w-5 h-5 text-red-500" />
                          )}
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};