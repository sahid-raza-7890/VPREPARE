import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Timer, ShieldAlert, CheckCircle, XCircle, Trophy, Zap, AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';
import { Card, CardHeader, CardTitle, CardContent, CardFooter, CardDescription } from '../ui/Card';
import { Button } from '../ui/Button';
import { Progress } from '../ui/Progress';

/**
 * RevisionGauntlet Component
 * A hardcore, tiered testing environment for the VPREPARE V-8 system.
 */
const RevisionGauntlet = ({ masterBank, examKit, dayLevel, onDashboardReturn }) => {
  // --- GAUNTLET STATE ---
  const [activeQuestions, setActiveQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [failedConcepts, setFailedConcepts] = useState([]);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);

  // --- LOGIC: QUESTION POOL GENERATION ---
  const generateTestPool = useCallback(() => {
    const shuffle = (array) => [...array].sort(() => Math.random() - 0.5);
    const pick = (array, n) => shuffle(array || []).slice(0, n);

    let pool = [];
    if (dayLevel === 1) {
      pool = [...pick(masterBank.standard, 2), ...pick(masterBank.hard, 3)];
    } else if (dayLevel === 3) {
      pool = [...pick(masterBank.hard, 2), ...pick(masterBank.very_hard, 5)];
    } else if (dayLevel === 7) {
      pool = [...pick(masterBank.very_hard, 3), ...pick(masterBank.extreme, 7)];
    }

    setActiveQuestions(shuffle(pool));
    setCurrentIndex(0);
    setScore(0);
    setIsFinished(false);
    setFailedConcepts([]);
    setCooldownRemaining(0);
    setTimeLeft(30);
    setSelectedOption(null);
    setIsAnswered(false);
  }, [masterBank, dayLevel]);

  // Initialize pool
  useEffect(() => {
    generateTestPool();
  }, [generateTestPool]);

  // --- LOGIC: TIMER (DAY 3 & 7) ---
  useEffect(() => {
    if (isFinished || cooldownRemaining > 0 || isAnswered) return;
    if (dayLevel === 1) return; // No timer for Day 1

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleAnswer(null, true); // Time's up!
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isFinished, cooldownRemaining, isAnswered, dayLevel, currentIndex]);

  // --- LOGIC: COOLDOWN ---
  useEffect(() => {
    if (cooldownRemaining <= 0) return;

    const timer = setInterval(() => {
      setCooldownRemaining((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [cooldownRemaining]);

  // --- HANDLERS ---
  const handleAnswer = (option, isTimeout = false) => {
    if (isAnswered) return;

    const currentQ = activeQuestions[currentIndex];
    const isCorrect = !isTimeout && option === currentQ.correct_answer;

    setSelectedOption(option);
    setIsAnswered(true);

    if (isCorrect) {
      setScore((prev) => prev + 1);
    } else {
      setFailedConcepts((prev) => [...new Set([...prev, currentQ.related_concept])]);
    }

    // Auto-advance after 1.5 seconds
    setTimeout(() => {
      if (currentIndex < activeQuestions.length - 1) {
        setCurrentIndex((prev) => prev + 1);
        setTimeLeft(30);
        setSelectedOption(null);
        setIsAnswered(false);
      } else {
        handleFinish(isCorrect ? score + 1 : score);
      }
    }, 1500);
  };

  const handleFinish = (finalScore) => {
    const totalReq = dayLevel === 1 ? 4 : (dayLevel === 3 ? 6 : 8);
    const passed = finalScore >= totalReq;

    setIsFinished(true);
    if (passed) {
      confetti({ particleCount: 200, spread: 80, origin: { y: 0.6 } });
    } else {
      setCooldownRemaining(300); // 5 minutes penalty
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  // --- VIEW: LOADING / EMPTY ---
  if (activeQuestions.length === 0) return null;

  const currentQ = activeQuestions[currentIndex];
  const progress = ((currentIndex + 1) / activeQuestions.length) * 100;

  // --- VIEW: COOLDOWN / FAILURE SCREEN ---
  if (isFinished && cooldownRemaining > 0) {
    return (
      <div className="max-w-2xl mx-auto py-10 px-4">
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="border-4 border-destructive shadow-2xl">
            <CardHeader className="text-center bg-destructive/10 pb-8">
              <div className="mx-auto w-20 h-20 bg-destructive/20 rounded-full flex items-center justify-center mb-4">
                <ShieldAlert className="w-12 h-12 text-destructive animate-pulse" />
              </div>
              <CardTitle className="text-4xl font-black text-destructive tracking-tighter uppercase">Gauntlet Failed</CardTitle>
              <CardDescription className="text-lg font-bold text-destructive/80">ACCESS LOCKED</CardDescription>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              <div className="text-center">
                <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-2">Recovery Cooldown</p>
                <span className="text-6xl font-mono font-black">{formatTime(cooldownRemaining)}</span>
              </div>

              <div className="space-y-4">
                <h3 className="font-black flex items-center gap-2 text-destructive uppercase">
                  <Zap className="w-5 h-5 fill-current" /> Memory Leaks Detected
                </h3>
                <div className="grid gap-3">
                  {failedConcepts.map((concept, i) => {
                    const leakText = examKit.perfect_answer_bullets.find(b => b.toLowerCase().includes(concept.toLowerCase())) 
                                   || `Focus on: ${concept}`;
                    return (
                      <Card key={i} className="border-destructive/30 bg-destructive/5">
                        <CardContent className="p-4 flex gap-3">
                          <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
                          <p className="text-sm font-medium leading-tight">{leakText}</p>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </CardContent>
            <CardFooter className="p-6 bg-muted/30">
              <Button variant="outline" className="w-full h-12" onClick={onDashboardReturn}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
              </Button>
            </CardFooter>
          </Card>
        </motion.div>
      </div>
    );
  }

  // --- VIEW: SUCCESS SCREEN ---
  if (isFinished && cooldownRemaining <= 0) {
    const totalReq = dayLevel === 1 ? 4 : (dayLevel === 3 ? 6 : 8);
    const passed = score >= totalReq;

    if (passed) {
      return (
        <div className="max-w-2xl mx-auto py-10 px-4">
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring" }}>
            <Card className="border-4 border-primary shadow-2xl overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-2 bg-primary animate-pulse" />
              <CardHeader className="text-center pt-12 pb-8">
                <div className="mx-auto w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center mb-6 border-4 border-primary/20">
                  <Trophy className="w-12 h-12 text-primary" />
                </div>
                <CardTitle className="text-5xl font-black tracking-tighter uppercase mb-2">Gauntlet Survived!</CardTitle>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-primary text-primary-foreground rounded-full text-xs font-black uppercase tracking-widest">
                  <Zap className="w-4 h-4 fill-current" /> {dayLevel === 7 ? "Master Badge Unlocked" : `Day ${dayLevel} Complete`}
                </div>
              </CardHeader>
              <CardContent className="text-center px-10 pb-12">
                <div className="text-6xl font-black mb-4">{score}/{activeQuestions.length}</div>
                <p className="text-muted-foreground leading-relaxed">
                  Elite synchronization achieved. Your neural pathways for this topic are now optimized for permanent storage.
                </p>
              </CardContent>
              <CardFooter className="p-8 bg-muted/30 flex flex-col gap-4">
                <Button className="w-full h-14 text-xl font-black shadow-xl shadow-primary/20" onClick={onDashboardReturn}>
                  Claim Points & Return
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        </div>
      );
    } else {
      // Cooldown expired, show retry
      return (
        <div className="max-w-md mx-auto py-20 text-center">
          <h2 className="text-2xl font-black mb-6 uppercase">Neural Buffer Cleared</h2>
          <Button onClick={generateTestPool} className="w-full h-16 text-lg font-black" variant="default">
            <RefreshCw className="w-6 h-6 mr-3" /> Retry Gauntlet
          </Button>
        </div>
      );
    }
  }

  // --- VIEW: ACTIVE COMBAT ---
  return (
    <div className="max-w-2xl mx-auto py-6 px-4">
      {/* Header Info */}
      <div className="flex items-center justify-between mb-8">
        <div className="space-y-1">
          <h2 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">Revision Gauntlet</h2>
          <div className="flex items-center gap-2">
            <span className="text-2xl font-black">Day {dayLevel}</span>
            <div className="h-1.5 w-1.5 rounded-full bg-primary" />
            <span className="text-lg font-bold opacity-60">Quest {currentIndex + 1}/{activeQuestions.length}</span>
          </div>
        </div>
        
        {dayLevel > 1 && (
          <div className="flex items-center gap-3 px-4 py-2 bg-muted rounded-xl border border-border">
            <Timer className={`w-5 h-5 ${timeLeft <= 10 ? 'text-destructive animate-pulse' : 'text-primary'}`} />
            <span className={`text-2xl font-mono font-black ${timeLeft <= 10 ? 'text-destructive' : ''}`}>
              {timeLeft}s
            </span>
          </div>
        )}
      </div>

      <Progress value={progress} className="h-2 mb-10 bg-muted border border-border" />

      {/* Question Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -50, opacity: 0 }}
          transition={{ type: "spring", damping: 25, stiffness: 200 }}
        >
          <Card className="border-2 border-border/50 shadow-xl overflow-hidden">
            <CardHeader className="p-8">
              <p className="text-xl font-bold leading-tight md:text-2xl">
                {currentQ.question}
              </p>
            </CardHeader>
            <CardContent className="p-8 pt-0 grid grid-cols-1 gap-3">
              {currentQ.options.map((option, i) => {
                const isSelected = selectedOption === option;
                const isCorrect = option === currentQ.correct_answer;
                
                let variant = "outline";
                if (isAnswered) {
                  if (isCorrect) variant = "default";
                  else if (isSelected) variant = "destructive";
                }

                return (
                  <Button
                    key={i}
                    variant={variant}
                    disabled={isAnswered}
                    className={`h-auto min-h-[4rem] py-4 px-6 text-left justify-start text-base font-bold transition-all ${
                      isSelected && !isAnswered ? 'ring-4 ring-primary/20' : ''
                    }`}
                    onClick={() => handleAnswer(option)}
                  >
                    <span className="shrink-0 mr-4 flex items-center justify-center w-8 h-8 rounded-lg bg-muted text-muted-foreground font-black text-xs">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1">{option}</span>
                    {isAnswered && isCorrect && <CheckCircle className="w-5 h-5 ml-2" />}
                    {isAnswered && isSelected && !isCorrect && <XCircle className="w-5 h-5 ml-2" />}
                  </Button>
                );
              })}
            </CardContent>
            {isAnswered && !selectedOption && (
              <div className="bg-destructive/10 p-4 flex items-center justify-center gap-2 border-t border-destructive/20 text-destructive font-black text-xs uppercase tracking-widest">
                <ShieldAlert className="w-4 h-4" /> Time Expired - System Failure
              </div>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>

      <footer className="mt-8 flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground/40">
        <span>Combat Protocol v2.1</span>
        <span>Secure Session // Local Cache</span>
      </footer>
    </div>
  );
};

export default RevisionGauntlet;
