import React, { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { COURSE_CATALOG } from '../../lib/constants';
import { useUserStore } from '../../store/userStore';
import { AITutor } from '../../components/ai/AITutor';
import { SkillTree } from './SkillTree';
import { CodeSandbox } from './CodeSandbox';

interface CoursesViewProps {
  courseView: 'catalog' | 'domain' | 'pre-ad' | 'reading' | 'quiz' | 'post-quiz-ad' | 'post-ad' | 'completed';
  setCourseView: React.Dispatch<React.SetStateAction<any>>;
  setActiveTab: (tab: string) => void;
  setIsMobileMenuOpen: (open: boolean) => void;
}

export const CoursesView: React.FC<CoursesViewProps> = ({ courseView, setCourseView, setIsMobileMenuOpen }) => {
  const { 
    completedModules, markModuleComplete, isReadingMode, setIsReadingMode, 
    activeLearningPath, deductPoints, addNotification 
  } = useUserStore();

  const [selectedModule, setSelectedModule] = useState<any>(null);
  const [pdfRead, setPdfRead] = useState(false);
  const [adCountdown, setAdCountdown] = useState(15);
  const [quizAnswers, setQuizAnswers] = useState<{ [k: number]: number }>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [activeDomain, setActiveDomain] = useState<string>('all');
  const [activeSubjectFilter, setActiveSubjectFilter] = useState<string>('all');
  const [coursesLayout, setCoursesLayout] = useState<'grid' | 'tree'>('grid');
  const [enrollmentTarget, setEnrollmentTarget] = useState<any>(null);

  // ✨ AI Tooltip & Trigger States
  const [highlightPopup, setHighlightPopup] = useState<{ text: string; x: number; y: number } | null>(null);
  const [askAIText, setAskAIText] = useState<string | null>(null);
  const [showSandbox, setShowSandbox] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  // ⏱️ Dynamic Topic Timer — parse from selectedModule.time (e.g. '30m', '1h 20m')
  const parseTimeToSeconds = (timeStr: string): number => {
    if (!timeStr) return 300;
    const hourMatch = timeStr.match(/(\d+)\s*h/i);
    const minMatch = timeStr.match(/(\d+)\s*m/i);
    let total = 0;
    if (hourMatch) total += parseInt(hourMatch[1]) * 3600;
    if (minMatch) total += parseInt(minMatch[1]) * 60;
    return total || 300;
  };

  const [topicTimer, setTopicTimer] = useState(300);
  
  // 🛡️ Quiz Anti-Cheat + Timer
  const [questionTimer, setQuestionTimer] = useState(45);
  const [tabWarnings, setTabWarnings] = useState(0);
  const [showTabWarning, setShowTabWarning] = useState(false);

  // Set initial timer from topic duration when entering reading mode
  useEffect(() => {
    if (courseView === 'reading' && selectedModule) {
      setTopicTimer(parseTimeToSeconds(selectedModule.time));
    }
  }, [courseView, selectedModule]);

  // Countdown timer
  useEffect(() => {
    let timerId: NodeJS.Timeout;
    if (courseView === 'reading') {
      timerId = setInterval(() => {
        setTopicTimer(prev => {
          if (prev <= 1) {
            // ⏰ Auto-redirect to quiz when timer expires
            setPdfRead(true);
            setCourseView('quiz');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerId);
  }, [courseView, setCourseView]);

  useEffect(() => {
    if (['reading', 'quiz', 'pre-ad', 'post-quiz-ad', 'post-ad'].includes(courseView)) {
      setIsReadingMode(true);
    } else {
      setIsReadingMode(false);
    }
    return () => setIsReadingMode(false);
  }, [courseView, setIsReadingMode]);

  // 🖱️ SMART HIGHLIGHT LOGIC (Shows Tooltip, doesn't auto-open chat)
  const handleTextSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.toString().trim().length > 0) {
      const text = selection.toString().trim();
      // Only show popup for reasonable lengths (words or short sentences)
      if (text.length < 200) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        setHighlightPopup({
          text: text,
          x: rect.left + rect.width / 2,
          y: rect.top - 45, // Float right above the text
        });
      }
    } else {
      setHighlightPopup(null);
    }
  };

  useEffect(() => {
    if (courseView !== 'pre-ad' && courseView !== 'post-quiz-ad' && courseView !== 'post-ad') return;
    setAdCountdown(15);
    const timer = setInterval(() => {
      setAdCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          if (courseView === 'pre-ad') setCourseView('reading');
          else if (courseView === 'post-quiz-ad') setCourseView('post-ad');
          else setCourseView('catalog');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [courseView, setCourseView]);



  const handleOpenPdf = (module: any) => {
    setSelectedModule(module);
    setPdfRead(false);
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
    setQIdx(0);
    setAdCountdown(6);
    setCourseView('pre-ad');
  };
  
  // 45-second per-question timer for quiz
  useEffect(() => {
    if (courseView !== 'quiz' || quizSubmitted) return;
    setQuestionTimer(45);
    const timer = setInterval(() => {
      setQuestionTimer(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          const questions = getQuizQuestions(selectedModule?.id);
          if (qIdx < questions.length - 1) {
            setQIdx(qi => qi + 1);
          } else {
            handleQuizSubmit();
          }
          return 45;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseView, qIdx, quizSubmitted]);
  
  // Anti-cheat: detect tab switches during quiz
  const handleQuizVisibility = useCallback(() => {
    if (courseView !== 'quiz' || quizSubmitted) return;
    if (document.hidden) {
      setTabWarnings(prev => {
        const newCount = prev + 1;
        if (newCount >= 2) {
          const { deductPoints, addNotification } = useUserStore.getState();
          deductPoints(25);
          addNotification({ title: '⚠️ Anti-Cheat', message: '-25 V-Rewards for tab switching during quiz!', type: 'warning' });
        }
        setShowTabWarning(true);
        return newCount;
      });
    }
  }, [courseView, quizSubmitted]);
  
  useEffect(() => {
    document.addEventListener('visibilitychange', handleQuizVisibility);
    return () => document.removeEventListener('visibilitychange', handleQuizVisibility);
  }, [handleQuizVisibility]);

  const QUIZ_QUESTIONS: { [key: number]: { q: string, opts: string[], ans: number }[] } = {
    301: [
      { q: 'What does OOP stand for?', opts: ['Object Oriented Programming', 'Optimized Output Processing', 'Open Object Protocol', 'Ordered Operations Pipeline'], ans: 0 },
      { q: 'Which OOP concept hides internal implementation details?', opts: ['Inheritance', 'Polymorphism', 'Encapsulation', 'Abstraction'], ans: 2 },
      { q: 'A class that inherits from another is called?', opts: ['Parent class', 'Child class', 'Interface', 'Module'], ans: 1 },
      { q: 'Which keyword creates an object in Java?', opts: ['create', 'make', 'new', 'build'], ans: 2 },
      { q: 'What is a constructor?', opts: ['A destructor method', 'A method that initializes an object', 'A static method', 'An abstract method'], ans: 1 },
      { q: 'Polymorphism means?', opts: ['One class, one form', 'Many classes, many forms', 'One name, many forms', 'Many names, one form'], ans: 2 },
      { q: 'Which of these is NOT an OOP principle?', opts: ['Encapsulation', 'Compilation', 'Inheritance', 'Polymorphism'], ans: 1 },
      { q: 'An abstract class in Java?', opts: ['Can be instantiated', 'Cannot be instantiated', 'Has no methods', 'Is always final'], ans: 1 },
      { q: 'Interface in Java is used to achieve?', opts: ['Multiple inheritance', 'Single inheritance', 'Encapsulation only', 'Compilation speed'], ans: 0 },
      { q: 'Which access modifier makes a member accessible only within its class?', opts: ['public', 'protected', 'private', 'default'], ans: 2 },
    ],
  };

  const GENERIC_QUIZ = [
    { q: 'This topic covers foundational concepts. A key characteristic of this subject is?', opts: ['Option A — Memorization only', 'Option B — Conceptual understanding', 'Option C — Rote learning', 'Option D — None of the above'], ans: 1 },
    { q: 'Which approach best helps you retain what you studied?', opts: ['Reading once', 'Spaced repetition review', 'Skipping revision', 'Random cramming'], ans: 1 },
    { q: 'Active recall means?', opts: ['Reading notes repeatedly', 'Testing yourself from memory', 'Highlighting text', 'Watching videos'], ans: 1 },
    { q: 'The Feynman Technique involves?', opts: ['Memorizing formulas', 'Explaining concepts simply as if teaching', 'Solving past papers', 'Using flashcards only'], ans: 1 },
    { q: 'Interleaved practice means?', opts: ['Practicing one topic for hours', 'Mixing different topics in a session', 'Studying in the same order always', 'Avoiding difficult topics'], ans: 1 },
    { q: 'Which memory type is built through spaced repetition?', opts: ['Short-term memory', 'Working memory', 'Long-term memory', 'Episodic memory'], ans: 2 },
    { q: 'What is the primary goal of a validation quiz?', opts: ['Grade you with percentages', 'Verify genuine understanding of the topic', 'Rank you globally', 'Test reading speed'], ans: 1 },
    { q: 'In the 1-3-7 rule, you review a topic on which days?', opts: ['1, 2, 3', '3, 5, 7', '1, 3, 7', '2, 4, 6'], ans: 2 },
    { q: 'A minimum score of 7/10 on this quiz means?', opts: ['You passed randomly', 'You demonstrated solid understanding', 'You need to retake immediately', 'You are done forever'], ans: 1 },
    { q: 'After passing, this topic enters Revision Sessions to reinforce?', opts: ['Short-term cramming', 'Long-term memory via spaced review', 'One-time knowledge', 'Speed reading'], ans: 1 },
  ];

  const getQuizQuestions = (id: number) => QUIZ_QUESTIONS[id] || GENERIC_QUIZ;

  const handleQuizAnswerAndAdvance = (answerIdx: number) => {
    const questions = getQuizQuestions(selectedModule?.id);
    setQuizAnswers(prev => ({ ...prev, [qIdx]: answerIdx }));
    // Auto-advance after brief visual delay
    setTimeout(() => {
      if (qIdx < questions.length - 1) {
        setQIdx(qi => qi + 1);
      }
      // Last question doesn't auto-advance — user must submit
    }, 350);
  };

  const handleQuizSubmit = () => {
    const questions = getQuizQuestions(selectedModule?.id);
    let correct = 0;
    questions.forEach((q, i) => { if (quizAnswers[i] === q.ans) correct++; });
    setQuizScore(correct);
    setQuizSubmitted(true);
    
    if (correct >= 7 && selectedModule) {
      const quizPct = Math.round((correct / 10) * 100);
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['rgb(var(--brand-rgb))', '#22c55e', '#3B82F6', '#F59E0B'] });
      markModuleComplete(selectedModule, quizPct);
    }
  };

  const DOMAINS = [
    { id: 'all', label: 'All', emoji: '🌐' },
    { id: 'school', label: 'School', emoji: '🏫' },
    { id: 'intermediate', label: 'Intermediate', emoji: '📚' },
    { id: 'college', label: 'College', emoji: '🎓' },
    { id: 'professional', label: 'Professional', emoji: '💼' },
  ];

  const pathFilteredCatalog = COURSE_CATALOG.filter(c => {
    if (activeLearningPath.includes('Java Foundation') || activeLearningPath.includes('Phase 1') || activeLearningPath.includes('PHASE 1')) {
      return c.subject === 'Programming';
    }
    return true; // Fallback for other paths not yet strictly defined
  });

  const filtered = pathFilteredCatalog.filter(c => (activeDomain === 'all' || c.domain === activeDomain) && (activeSubjectFilter === 'all' || c.subject === activeSubjectFilter));
  const subjects = ['all', ...Array.from(new Set(pathFilteredCatalog.filter(c => activeDomain === 'all' || c.domain === activeDomain).map(c => c.subject)))];
  const total = filtered.length;
  const done = filtered.filter(c => completedModules.includes(c.id)).length;
  const { enrolledCourses, enrollInCourse } = useUserStore();

  const handleGridItemClick = (mod: any) => {
    if (completedModules.includes(mod.id) || enrolledCourses.includes(mod.id)) {
      handleOpenPdf(mod);
    } else {
      setEnrollmentTarget(mod);
    }
  };

  return (
    // Clicking anywhere clears the popup
    <div className="animate-[slide-up-fade_0.4s_ease-out] w-full h-full flex flex-col relative" onClick={() => setHighlightPopup(null)}>

      {/* ── ENROLLMENT MODAL ── */}
      {enrollmentTarget && (
        <div className="absolute inset-0 bg-[rgb(var(--bg-main))]/90 backdrop-blur-md z-[200] flex items-center justify-center p-6 animate-[slide-up-fade_0.3s_ease-out]">
          <div className="bg-[rgb(var(--bg-card))] border border-white/10 p-8 rounded-[2rem] max-w-sm w-full text-center shadow-2xl relative">
            <div className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-4xl mb-4" style={{ background: `${enrollmentTarget.color}20`, border: `1px solid ${enrollmentTarget.color}40` }}>
              {enrollmentTarget.emoji}
            </div>
            <h3 className="text-xl font-black text-white leading-snug mb-2">{enrollmentTarget.title}</h3>
            <p className="text-xs text-gray-400 mb-6 bg-white/5 p-3 rounded-xl border border-white/5">
              You haven't enrolled in this course yet. Enroll to add it to your Skill Tree and unlock its curriculum.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setEnrollmentTarget(null)} className="flex-1 py-3 text-xs font-bold uppercase tracking-widest text-gray-400 bg-white/5 border border-white/10 rounded-xl hover:text-white hover:bg-white/10 transition-all">Cancel</button>
              <button onClick={() => { 
                enrollInCourse(enrollmentTarget.id); 
                handleOpenPdf(enrollmentTarget); 
                setEnrollmentTarget(null); 
              }} className="flex-1 py-3 text-xs font-black uppercase tracking-widest text-white bg-brand shadow-[0_0_15px_rgba(var(--brand-rgb),0.4)] rounded-xl hover:opacity-90 transition-all">Enroll & Start</button>
            </div>
          </div>
        </div>
      )}

      {/* ── PRE-AD SCREEN ── */}
      {courseView === 'pre-ad' && selectedModule && (
        <div className="absolute inset-0 bg-[rgb(var(--bg-main))] z-[100] flex flex-col items-center justify-center p-6 animate-[slide-up-fade_0.3s_ease-out]">
          <div className="w-full max-w-md bg-[rgb(var(--bg-card))] border border-white/10 rounded-[2rem] p-8 flex flex-col items-center gap-6 shadow-2xl text-center">
            <div className="w-14 h-14 rounded-2xl bg-brand/10 border border-brand/30 flex items-center justify-center text-3xl">{selectedModule.emoji}</div>
            <div>
              <p className="text-[10px] font-black text-brand uppercase tracking-widest mb-2">About to start</p>
              <h2 className="text-xl font-black text-white leading-snug">{selectedModule.title}</h2>
              <p className="text-xs text-gray-500 mt-2">{selectedModule.pages} pages · {selectedModule.time} · 10 questions · min 7/10 to pass</p>
            </div>
            <div className="w-full bg-gradient-to-br from-[#111] to-[#1a1a1a] border border-white/10 rounded-2xl p-6 flex flex-col items-center gap-3">
              <div className="w-full h-20 bg-white/5 rounded-xl flex items-center justify-center border border-dashed border-white/10">
                <p className="text-xs text-gray-600 font-bold uppercase tracking-widest">[ Advertisement ]</p>
              </div>
              <p className="text-[10px] text-gray-600 font-medium">Ad supports free learning on VPREPARE</p>
            </div>
            <div className="flex items-center gap-3">
              {adCountdown > 0 ? (
                <div className="flex items-center gap-2 px-5 py-3 bg-white/5 border border-white/10 rounded-xl">
                  <svg className="w-4 h-4 text-brand animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  <span className="text-sm font-black text-white">{adCountdown}s</span>
                  <span className="text-xs text-gray-500 font-medium">Starting in...</span>
                </div>
              ) : (
                <button onClick={() => setCourseView('reading')} className="px-8 py-3 bg-[rgb(var(--brand-rgb))] text-white font-black text-xs uppercase tracking-widest rounded-xl shadow-[0_0_20px_rgba(var(--brand-rgb),0.4)] hover:opacity-90 transition-all">Start Reading →</button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── READING SCREEN ── */}
      {courseView === 'reading' && selectedModule && (
        <div className={`absolute inset-0 bg-[rgb(var(--bg-main))] z-[110] flex flex-col animate-[slide-up-fade_0.3s_ease-out] transition-all duration-500`}>
          
          <div className="h-16 lg:h-20 border-b border-white/10 bg-[rgb(var(--bg-card))]/80 backdrop-blur-md flex items-center justify-between px-4 sm:px-8 shrink-0 z-20">
            <div className="flex items-center gap-3 sm:gap-6 min-w-0">
              <button 
                onClick={() => { setCourseView('domain'); if(isReadingMode) setIsReadingMode(false); }} 
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all active:scale-90"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
              </button>
              <div className="min-w-0">
                <p className="text-[9px] sm:text-[10px] font-black text-brand uppercase tracking-widest truncate">{selectedModule.domainLabel || 'Course'}</p>
                <h3 className="text-sm sm:text-base font-black text-white truncate max-w-[150px] sm:max-w-none tracking-tight">{selectedModule.title}</h3>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              <button onClick={() => setIsReadingMode(!isReadingMode)} className={`p-2 lg:px-4 lg:py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 border active:scale-95 ${isReadingMode ? 'bg-brand text-white border-brand shadow-[0_0_20px_rgba(var(--brand-rgb),0.3)]' : 'bg-white/5 text-gray-400 border-white/10 hover:border-white/20'}`}>
                {isReadingMode ? <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 9l6 6m0-6l-6 6m12-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg><span className="hidden lg:inline">Normal View</span></> : <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg><span className="hidden lg:inline">Full Screen</span></>}
              </button>
              {selectedModule.subject === 'Programming' && (
                <button
                  onClick={() => setShowSandbox(!showSandbox)}
                  className={`flex text-[10px] font-black uppercase tracking-widest px-3 py-2 rounded-xl border transition-all items-center gap-1.5 active:scale-95 ${showSandbox ? 'bg-[#10B981]/10 text-[#10B981] border-[#10B981]/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'bg-white/5 text-gray-400 border-white/10 hover:text-[#10B981] hover:bg-[#10B981]/10'}`}
                >
                  💻 <span className="hidden sm:inline">{showSandbox ? 'Close Sandbox' : 'Code Sandbox'}</span>
                </button>
              )}
              <div className="flex items-center gap-2 px-3 py-2 rounded-full bg-[rgb(var(--brand-rgb),0.1)] border border-[rgb(var(--brand-rgb),0.3)] shadow-[0_0_10px_rgba(var(--brand-rgb),0.2)] text-[10px] font-black tracking-widest text-[rgb(var(--brand-rgb))]">
                <span className="animate-pulse">⏱</span>
                {Math.floor(topicTimer / 60).toString().padStart(2, '0')}:{(topicTimer % 60).toString().padStart(2, '0')}
              </div>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden relative">
            {/* Sidebar hidden in reading mode or on small screens */}
            {!isReadingMode && (
              <div className="hidden xl:flex w-80 border-r border-white/10 flex-col bg-[rgb(var(--bg-card))]/50 backdrop-blur-xl shrink-0 z-10 transition-all duration-500">
                <div className="p-6 border-b border-white/10">
                  <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-1">Module Content</h4>
                  <p className="text-xs font-bold text-white truncate">Chapter Breakdown</p>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-2 scrollbar-hide">
                  <div className="p-4 rounded-2xl bg-brand/10 border border-brand/30">
                    <p className="text-[9px] font-black text-brand uppercase tracking-widest mb-1">Current</p>
                    <p className="text-xs font-bold text-white leading-snug">{selectedModule.title}</p>
                  </div>
                  <div className="p-4 rounded-2xl border border-white/5 opacity-50 bg-white/5">
                    <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-1">Next Topic</p>
                    <p className="text-xs font-bold text-gray-400 leading-snug">System Architecture Overview</p>
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto scrollbar-hide bg-[#050505] relative outline-none" tabIndex={0}>
              <div 
                className={`${isReadingMode ? 'w-full px-4 sm:px-12 lg:px-24' : 'max-w-5xl mx-auto px-6 lg:px-16'} py-12 lg:py-20 transition-all duration-700 font-serif`}
                onMouseUp={handleTextSelection}
                onTouchEnd={handleTextSelection}
                onScroll={(e) => { const el = e.currentTarget; if (el.scrollTop + el.clientHeight >= el.scrollHeight - 100) setPdfRead(true); setHighlightPopup(null); }}
              >
            {/* The actual "Paper" - Now max-w-5xl and spans the screen width */}
            <div className="w-full max-w-5xl bg-[rgb(var(--bg-card))] px-6 py-12 md:px-16 md:py-20 lg:px-24 min-h-screen text-gray-300 transition-all duration-500 shadow-sm border-x border-white/5">
              <h1 className="text-4xl md:text-5xl font-black text-white border-b-2 border-white/10 pb-6 mb-10 font-jakarta leading-tight">{selectedModule.title}</h1>
              <p className="text-sm text-gray-500 mb-10 font-medium uppercase tracking-widest">{selectedModule.subject} · {selectedModule.domainLabel} Level · {selectedModule.pages} Pages</p>
              
              <div className="space-y-8 text-lg md:text-xl leading-relaxed font-serif">
                <p>Welcome to this immersive reading module. Try selecting any word in this text right now! When studying complex topics like <strong>Kinematics</strong> or <strong>Encapsulation</strong>, it's completely normal to run into words you don't fully understand right away.</p>
                <p>A common mistake students make is skipping over confusing terminology. For instance, if you don't understand the concept of a <strong>Deadlock</strong> in an operating system, it makes the rest of the chapter nearly impossible to grasp.</p>
                <p>Simply highlight a word or phrase with your mouse (or finger on mobile), and a small tooltip will appear. If you click it, the AI will instantly slide in to explain it.</p>
              </div>

              {/* Rich educational demo content */}
              <div className="my-14">
                <h2 className="text-2xl font-black text-white mb-6 font-jakarta">Chapter 1 — Core Principles</h2>
                <p>Every great journey in learning starts with a solid foundation. understanding the <strong>core principles</strong> is not about memorizing definitions — it's about internalizing how systems work at a fundamental level.</p>
                <p className="mt-4">Consider the analogy of learning to drive. You don't start by studying the engine's combustion cycle. You start with the <strong>steering wheel</strong>, the <strong>brake</strong>, and the <strong>accelerator</strong>. Similarly, in this course, we'll build your intuition first, then layer complexity on top.</p>
                <blockquote className="border-l-4 border-brand pl-6 my-8 text-gray-400 italic text-base">"The expert in anything was once a beginner." — Helen Hayes</blockquote>
                <p className="mt-4">Key terminology you should internalize: <strong className="text-brand">Abstraction</strong> — the process of hiding complexity and exposing only the necessary parts. Think of it like a TV remote: you press "Volume Up" without needing to know the electronic circuitry inside.</p>
              </div>
              <div className="my-14">
                <h2 className="text-2xl font-black text-white mb-6 font-jakarta">Chapter 2 — Building Blocks</h2>
                <p>Now that we've established the conceptual foundation, let's examine the <strong>building blocks</strong> that compose this subject area. Each concept we cover here will directly connect to the validation quiz at the end.</p>
                <p className="mt-4">The relationship between theory and practice is cyclical. Reading about a concept creates a <strong>mental model</strong>. Attempting the quiz tests whether that model is accurate. Reviewing mistakes refines the model. This cycle is what transforms <em>surface-level familiarity</em> into <strong>deep understanding</strong>.</p>
                <div className="bg-[rgb(var(--bg-main))] border border-white/10 rounded-xl p-6 my-8">
                  <p className="text-xs font-black text-brand uppercase tracking-widest mb-3">📋 Quick Summary</p>
                  <ul className="list-disc list-inside space-y-2 text-sm text-gray-400">
                    <li>Foundation concepts must be understood before advancing</li>
                    <li>Each chapter builds on the previous one</li>
                    <li>Highlight any word to ask the AI tutor for clarification</li>
                    <li>Score 7/10 or higher on the quiz to pass</li>
                  </ul>
                </div>
              </div>
              <div className="my-14">
                <h2 className="text-2xl font-black text-white mb-6 font-jakarta">Chapter 3 — Practical Application</h2>
                <p>Theory without application is incomplete. In this section, we explore <strong>real-world examples</strong> and scenarios where these concepts are applied daily by professionals around the globe.</p>
                <p className="mt-4">Whether you're building software, analyzing data, solving physics problems, or securing networks — the principles you've learned in this module form the <strong>backbone</strong> of professional competence.</p>
                <p className="mt-4">🧪 <strong>Pro Tip:</strong> Open the Live Sandbox below to experiment with code examples in real-time. There's no better way to learn than by <em>doing</em>.</p>
              </div>
              
              <div className="mt-12 p-8 bg-[rgb(var(--brand-rgb),0.1)] border-l-4 border-[rgb(var(--brand-rgb))] rounded-r-2xl">
                <p className="text-base font-bold text-white">End of Document</p>
                <p className="text-sm text-gray-400 mt-2">You've reached the end. You can now proceed to the validation quiz.</p>
              </div>
                </div>
              </div>
            </div>
            
            {/* ✨ HIGHLIGHT TO ASK POPUP ✨ */}
            {highlightPopup && (
              <button
                className="fixed z-[100] bg-gradient-to-r from-[#000000] to-[#111111] text-white text-[11px] font-black px-4 py-2.5 rounded-xl shadow-[0_15px_40px_rgba(0,0,0,0.4)] hover:scale-105 hover:bg-brand transition-all flex items-center gap-2 border border-white/20 animate-[modal-pop_0.15s_ease-out]"
                style={{ 
                  left: highlightPopup.x, 
                  top: highlightPopup.y, 
                  transform: 'translateX(-50%)' 
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setAskAIText(highlightPopup.text);
                  setHighlightPopup(null);
                  window.getSelection()?.removeAllRanges();
                }}
              >
                <span className="text-lg">✨</span> Ask AI
              </button>
            )}

            {/* 💻 DYNAMIC CODE SANDBOX OVERLAY */}
            {showSandbox && (
              <div className="absolute top-16 right-0 bottom-20 w-full sm:w-[500px] z-[90] border-l border-white/10 shadow-2xl bg-[rgb(var(--bg-card))] animate-[slide-left-fade_0.3s_ease-out] flex flex-col">
                 <div className="flex-1 overflow-hidden relative">
                   <CodeSandbox onClose={() => setShowSandbox(false)} />
                 </div>
              </div>
            )}

          </div>

          <div className="h-20 border-t border-white/10 bg-[rgb(var(--bg-card))] flex items-center justify-between px-4 md:px-6 shrink-0 shadow-[0_-10px_30px_rgba(0,0,0,0.5)] z-10 pb-[env(safe-area-inset-bottom,0px)]">
            <div className="hidden sm:flex items-center gap-3">
              <span className={`w-3 h-3 rounded-full transition-colors ${pdfRead ? 'bg-[#22c55e] shadow-[0_0_10px_#22c55e]' : 'bg-gray-600 animate-pulse'}`}></span>
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{pdfRead ? 'Reading Verified — Ready for Quiz' : 'Scroll to the bottom to unlock quiz'}</p>
            </div>
            <div className="flex gap-3 w-full sm:w-auto">
              <button onClick={() => setPdfRead(true)} className={`px-5 py-3 rounded-xl text-xs font-bold transition-all flex-1 sm:flex-none border ${pdfRead ? 'bg-[#22c55e]/10 text-[#22c55e] border-[#22c55e]/30' : 'bg-white/5 text-white border-white/10 hover:bg-white/10'}`}>{pdfRead ? '✓ Done' : 'Mark as Read'}</button>
              <button onClick={() => pdfRead && setCourseView('quiz')} disabled={!pdfRead} className={`px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all flex items-center gap-2 flex-1 sm:flex-none ${pdfRead ? 'bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.4)] hover:bg-brand' : 'bg-[rgb(var(--bg-card))] text-gray-600 cursor-not-allowed border border-white/5'}`}>Start Validation Quiz →</button>
            </div>
          </div>
        </div>
      )}

      {/* ── QUIZ SCREEN ── */}
      {courseView === 'quiz' && selectedModule && (() => {
        const questions = getQuizQuestions(selectedModule.id);
        const q = questions[qIdx] || questions[0];
        
        // Anti-cheat visibility listener
        // eslint-disable-next-line react-hooks/rules-of-hooks
        useEffect(() => {
          const handleVisibility = () => {
            if (document.hidden && courseView === 'quiz' && !quizSubmitted) {
              setTabWarnings(prev => {
                const newCount = prev + 1;
                if (newCount >= 2) {
                  deductPoints(25);
                  addNotification({ title: '🚨 Anti-Cheat Triggered', message: '-25 Rewards for tab switching during Validation Quiz.', type: 'error' });
                }
                setShowTabWarning(true);
                return newCount;
              });
            }
          };
          document.addEventListener('visibilitychange', handleVisibility);
          return () => document.removeEventListener('visibilitychange', handleVisibility);
        }, []);

        return (
          <div className="absolute inset-0 bg-[rgb(var(--bg-main))] z-[110] flex flex-col animate-[slide-up-fade_0.3s_ease-out]">
            {/* Anti-cheat warning overlay */}
            {showTabWarning && (
              <div className="absolute inset-0 z-[200] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 animate-modal">
                <div className="bg-[rgb(var(--bg-card))] border-2 border-red-500/50 rounded-2xl p-8 max-w-md text-center shadow-[0_0_60px_rgba(239,68,68,0.3)]">
                  <div className="w-16 h-16 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4"><span className="text-3xl">🚨</span></div>
                  <h3 className="text-xl font-black text-red-400 mb-2">{tabWarnings >= 2 ? 'POINTS DEDUCTED!' : 'WARNING: Tab Switch Detected!'}</h3>
                  <p className="text-sm text-gray-400 mb-6">{tabWarnings >= 2 ? '-25 V-Rewards deducted. Stay on this page!' : 'First warning. Next offense will deduct 25 V-Rewards.'}</p>
                  <button onClick={() => setShowTabWarning(false)} className="px-8 py-3 bg-red-500 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-red-600 transition-all">I Understand</button>
                </div>
              </div>
            )}
            <div className="h-auto min-h-[56px] border-b border-white/10 bg-[rgb(var(--bg-card))] flex flex-wrap sm:flex-nowrap items-center justify-between px-4 sm:px-6 py-2.5 sm:py-0 gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] font-black text-brand uppercase tracking-widest shrink-0">Quiz</span>
                <span className="text-[10px] font-bold text-gray-500 truncate max-w-[120px] sm:max-w-[200px] md:max-w-none">· {selectedModule.title}</span>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto">
                {/* Per-question timer */}
                <div className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[10px] sm:text-xs font-black ${questionTimer <= 10 ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse' : questionTimer <= 20 ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-brand/10 text-brand border border-brand/30'}`}>
                  <span>⏱</span> {questionTimer}s
                </div>
                {tabWarnings > 0 && <span className="text-[9px] font-black text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-1 rounded">⚠️ {tabWarnings}</span>}
                {!quizSubmitted && (
                  <button onClick={() => { setCourseView('catalog'); setQuizAnswers({}); setQuizSubmitted(false); }} className="text-[10px] font-bold text-gray-500 border border-white/10 px-3 sm:px-4 py-2 rounded-lg hover:text-red-400 hover:border-red-400/30 transition-all duration-200 uppercase tracking-widest active:scale-95">Abort</button>
                )}
              </div>
            </div>

            {!quizSubmitted ? (
              <div className="flex-1 flex flex-col p-4 sm:p-6 max-w-3xl mx-auto w-full select-none overflow-y-auto">
                <div className="flex gap-1.5 mb-6 sm:mb-8 overflow-x-auto whitespace-nowrap scrollbar-hide pb-2 -mx-1 px-1">
                  {questions.map((_, i) => (
                    <div key={i} className={`w-7 h-7 rounded-lg text-[10px] font-black flex items-center justify-center shrink-0 transition-all duration-200 ${i === qIdx ? 'bg-brand text-white shadow-[0_0_10px_rgba(var(--brand-rgb),0.5)] scale-110' : quizAnswers[i] !== undefined ? 'bg-brand/20 text-brand border border-brand/30' : 'bg-white/5 text-gray-500'}`}>{i + 1}</div>
                  ))}
                </div>
                <p className="text-[10px] font-black text-brand uppercase tracking-[0.3em] mb-3">Question {qIdx + 1} of {questions.length}</p>
                <h2 className="text-lg sm:text-xl md:text-2xl font-black text-white mb-6 sm:mb-8 leading-snug flex-shrink-0 select-none">{q.q}</h2>
                <div className="space-y-3 flex-1">
                  {q.opts.map((opt, i) => (
                    <button key={i} onClick={() => handleQuizAnswerAndAdvance(i)} className={`w-full text-left p-3.5 sm:p-4 rounded-2xl font-bold text-sm transition-all duration-200 flex items-center gap-3 sm:gap-4 select-none active:scale-[0.98] ${quizAnswers[qIdx] === i ? 'bg-brand/20 border-2 border-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.2)]' : 'bg-[rgb(var(--bg-card))] border border-white/10 text-white hover:border-brand/50 hover:bg-brand/5'}`}>
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-xs font-black transition-all duration-200 ${quizAnswers[qIdx] === i ? 'bg-brand text-white' : 'bg-white/5 text-gray-500'}`}>{['A', 'B', 'C', 'D'][i]}</span>
                      {opt}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 sm:pt-6 border-t border-white/5 mt-4 sm:mt-6">
                  <span className="text-xs text-gray-500 font-bold">{Object.keys(quizAnswers).length} / {questions.length} answered</span>
                  {qIdx === questions.length - 1 && Object.keys(quizAnswers).length >= questions.length ? (
                    <button onClick={handleQuizSubmit} className="w-full sm:w-auto px-8 py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.4)] hover:opacity-90 transition-all duration-200 active:scale-95">Submit Quiz</button>
                  ) : (
                    <span className="text-[9px] text-gray-600 font-bold uppercase tracking-widest">No going back — answer locks in</span>
                  )}
                </div>
              </div>
            ) : (
              /* ── QUIZ RESULT ── */
              <div className="flex-1 flex flex-col items-center justify-center p-6 max-w-xl mx-auto w-full text-center gap-6">
                <div className={`w-24 h-24 rounded-full flex items-center justify-center text-4xl shadow-2xl ${quizScore >= 7 ? 'bg-[#22c55e]/20 border-2 border-[#22c55e] shadow-[0_0_40px_rgba(34,197,94,0.3)]' : 'bg-red-500/20 border-2 border-red-500 shadow-[0_0_40px_rgba(239,68,68,0.3)]'}`}>
                  {quizScore >= 7 ? '🎉' : '😔'}
                </div>
                <div>
                  <p className={`text-4xl font-black font-jakarta mb-2 ${quizScore >= 7 ? 'text-[#22c55e]' : 'text-red-500'}`}>{quizScore} <span className="text-2xl text-gray-500">/ 10</span></p>
                  <h2 className="text-2xl font-black text-white mb-2">{quizScore >= 7 ? 'Validation Passed! 🏆' : 'Not Passed — Try Again'}</h2>
                  <p className="text-sm text-gray-400">{quizScore >= 7 ? `You scored ${quizScore}/10. +${selectedModule.reward} V-Rewards earned. Course added to Revision Sessions.` : `You need at least 7/10 to pass. You scored ${quizScore}/10. Review the material and try again.`}</p>
                </div>
                {quizScore >= 7 && (
                  <div className="w-full bg-[#22c55e]/5 border border-[#22c55e]/20 rounded-2xl p-4 flex items-center gap-4">
                    <span className="text-2xl">📅</span>
                    <div className="text-left">
                      <p className="text-sm font-black text-white">Added to Revision Sessions</p>
                      <p className="text-xs text-gray-500 mt-0.5">Review scheduled: Day 3 and Day 7 for 2× bonus points</p>
                    </div>
                  </div>
                )}
                <div className="flex gap-3 w-full">
                  {quizScore < 7 && (
                    <button onClick={() => { setQuizAnswers({}); setQuizSubmitted(false); }} className="flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all">Retry Quiz</button>
                  )}
                  {quizScore >= 7 ? (
                    <button onClick={() => { setCourseView('post-ad'); }} className="flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.4)] hover:bg-brand transition-all">Continue →</button>
                  ) : (
                    <button onClick={() => setCourseView('reading')} className="flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest bg-white text-black hover:bg-gray-200 transition-all">Re-read Material</button>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── POST-AD / COMPLETION SCREEN ── */}
      {courseView === 'post-ad' && selectedModule && (
        <div className="absolute inset-0 bg-[rgb(var(--bg-main))] z-[100] flex flex-col items-center justify-center p-6 animate-[slide-up-fade_0.3s_ease-out]">
          <div className="w-full max-w-md bg-[rgb(var(--bg-card))] border border-white/10 rounded-[2rem] p-8 flex flex-col items-center gap-6 shadow-2xl text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#22c55e]/10 border border-[#22c55e]/30 flex items-center justify-center text-3xl">✅</div>
            <div>
              <p className="text-[10px] font-black text-[#22c55e] uppercase tracking-widest mb-2">Almost done!</p>
              <h2 className="text-xl font-black text-white">Great work on {selectedModule.subject}!</h2>
              <p className="text-xs text-gray-500 mt-2">+{selectedModule.reward} V-Rewards · Streak updated · Added to revision queue</p>
            </div>
            <div className="w-full bg-gradient-to-br from-[#111] to-[#1a1a1a] border border-white/10 rounded-2xl p-6 flex flex-col items-center gap-3">
              <div className="w-full h-20 bg-white/5 rounded-xl flex items-center justify-center border border-dashed border-white/10">
                <p className="text-xs text-gray-600 font-bold uppercase tracking-widest">[ Advertisement ]</p>
              </div>
              <p className="text-[10px] text-gray-600 font-medium">Ad supports free learning on VPREPARE</p>
            </div>
            {adCountdown > 0 ? (
              <div className="flex items-center gap-2 px-5 py-3 bg-white/5 border border-white/10 rounded-xl">
                <svg className="w-4 h-4 text-[#22c55e] animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                <span className="text-sm font-black text-white">{adCountdown}s</span>
                <span className="text-xs text-gray-500 font-medium">Closing in...</span>
              </div>
            ) : (
              <button onClick={() => setCourseView('catalog')} className="w-full py-3 bg-[#22c55e] text-black font-black text-xs uppercase tracking-widest rounded-xl shadow-[0_0_20px_rgba(34,197,94,0.4)] hover:opacity-90 transition-all">Back to Courses ✓</button>
            )}
          </div>
        </div>
      )}

      {/* ── CATALOG VIEW ── */}
      {courseView === 'catalog' && (
        <>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-black font-jakarta text-white mb-1 tracking-tight">Courses</h2>
              <p className="text-gray-400 text-sm font-medium">Study. Validate. Earn. Courses across every level — school to professional.</p>
            </div>
            <div className="flex items-center gap-2 bg-[rgb(var(--bg-card))] border border-white/10 rounded-xl px-4 py-2.5 text-xs font-bold text-gray-400">{done} / {total} completed <span className="w-1.5 h-1.5 rounded-full bg-brand ml-1 shadow-[0_0_6px_rgb(var(--brand-rgb))]"></span></div>
          </div>

          <div className="flex gap-2 mb-4 overflow-x-auto pb-1 scrollbar-hide">
            {DOMAINS.map(d => (
              <button key={d.id} onClick={() => { setActiveDomain(d.id); setActiveSubjectFilter('all'); }} className={`whitespace-nowrap flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-full text-xs font-black uppercase tracking-widest transition-all ${activeDomain === d.id ? 'bg-brand text-white shadow-[0_0_15px_rgba(var(--brand-rgb),0.4)]' : 'bg-[rgb(var(--bg-card))] border border-white/10 text-gray-400 hover:text-white'}`}>
                <span>{d.emoji}</span> {d.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2 mb-6 overflow-x-auto pb-1 scrollbar-hide">
            {subjects.map(s => (
              <button key={s} onClick={() => setActiveSubjectFilter(s)} className={`whitespace-nowrap px-3 py-1.5 min-h-[44px] rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubjectFilter === s ? 'bg-white text-black' : 'bg-white/5 border border-white/10 text-gray-400 hover:text-white'}`}>
                {s === 'all' ? 'All Subjects' : s}
              </button>
            ))}
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-2 mb-6">
            <button onClick={() => setCoursesLayout('grid')} className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${coursesLayout === 'grid' ? 'bg-brand/10 text-brand border-brand/30' : 'bg-transparent border-white/5 text-gray-400 hover:text-white'}`}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
              Grid
            </button>
            <button onClick={() => setCoursesLayout('tree')} className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${coursesLayout === 'tree' ? 'bg-brand/10 text-brand border-brand/30' : 'bg-transparent border-white/5 text-gray-400 hover:text-white'}`}>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
              Skill Tree
            </button>
          </div>

          {/* Skill Tree View */}
          {coursesLayout === 'tree' && (
            <SkillTree onStartCourse={handleOpenPdf} activeDomain={activeDomain} />
          )}

          {/* Grid View */}
          {coursesLayout === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((mod) => {
              const isDone = completedModules.includes(mod.id);
              const isLocked = mod.prerequisiteId !== undefined && !completedModules.includes(mod.prerequisiteId);
              return (
                <div key={mod.id} className={`bg-[rgb(var(--bg-card))] border rounded-2xl p-6 flex flex-col shadow-xl group hover:-translate-y-1 transition-all duration-300 ${isDone ? 'border-[#22c55e]/20 hover:border-[#22c55e]/40' : isLocked ? 'border-white/5 opacity-50 grayscale saturate-0' : 'border-white/10 hover:border-white/20'}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl" style={{ background: `${mod.color}15`, border: `1px solid ${mod.color}30` }}>{isLocked ? '🔒' : mod.emoji}</div>
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded" style={{ background: `${mod.color}15`, color: mod.color }}>{mod.subject}</span>
                        <p className="text-[9px] text-gray-500 font-bold mt-1">{mod.domainLabel}</p>
                      </div>
                    </div>
                    {isDone && <span className="text-[9px] font-black text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20 px-2 py-1 rounded-lg">✓ Done</span>}
                    {isLocked && !isDone && <span className="text-[9px] font-black text-gray-500 bg-white/5 border border-white/10 px-2 py-1 rounded-lg">Locked</span>}
                  </div>
                  <h3 className={`text-base font-bold leading-snug mb-3 flex-1 ${isLocked ? 'text-gray-500' : 'text-white'}`}>{mod.title}</h3>
                  <div className="flex items-center gap-3 text-[10px] text-gray-500 font-bold mb-5">
                    <span>📄 {mod.pages} pages</span>
                    <span>⏱ {mod.time}</span>
                    <span className="ml-auto" style={{ color: mod.color }}>+{mod.reward} pts</span>
                  </div>
                  <button onClick={() => !isLocked && handleGridItemClick(mod)} disabled={isLocked} className={`w-full py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${isLocked ? 'bg-white/5 text-gray-600 cursor-not-allowed' : isDone ? 'bg-[#22c55e]/10 text-[#22c55e] border border-[#22c55e]/20 hover:bg-[#22c55e]/20' : enrolledCourses.includes(mod.id) ? 'bg-brand/20 text-brand border border-brand/30 hover:bg-brand hover:text-white' : 'bg-white text-black hover:bg-brand hover:text-white group-hover:shadow-[0_0_15px_rgba(var(--brand-rgb),0.3)]'}`}>
                    {isLocked ? 'Locked' : isDone ? 'Review Again' : enrolledCourses.includes(mod.id) ? 'Resume Course →' : 'Enroll Course'}
                  </button>
                </div>
              );
            })}
          </div>
          )}
        </>
      )}

      {/* 🤖 THE ISOLATED AI TUTOR COMPONENT */}
      <AITutor 
        courseView={courseView} 
        selectedModule={selectedModule} 
        highlightedText={askAIText} 
        clearHighlight={() => setAskAIText(null)} 
      />

    </div>
  );
};