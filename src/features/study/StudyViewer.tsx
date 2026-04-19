import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '../../components/ui/Button';
import { Progress } from '../../components/ui/Progress';
import { Card, CardContent } from '../../components/ui/Card';
import { useBehavioralTracking } from '../../hooks/useBehavioralTracking';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { 
  ArrowLeft, Eye, Timer, CheckCircle, Menu, X, 
  Terminal, BookOpen, ChevronRight, Zap, Play 
} from 'lucide-react';

interface Course {
  id: string;
  title: string;
  description: string;
  subject: string;
  content: {
    sections: Array<{
      title: string;
      content: string;
    }>;
  };
  duration?: number; // Minutes
}

interface StudyViewerProps {
  courseId: string;
  onComplete: (sessionId: string) => void;
  onBack: () => void;
}

export const StudyViewer: React.FC<StudyViewerProps> = ({ courseId, onComplete, onBack }) => {
  const { profile } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showAd, setShowAd] = useState(true);
  const [adCountdown, setAdCountdown] = useState(15);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [activeTopicTimer, setActiveTopicTimer] = useState(0); // Seconds
  
  const contentRef = useRef<HTMLDivElement>(null);
  const checkpointsRef = useRef<HTMLElement[]>([]);

  const { trackingData, setupCheckpoints, hasMetMinimumRequirements } = useBehavioralTracking();

  useEffect(() => {
    loadCourse();
    createSession();
  }, [courseId]);

  useEffect(() => {
    if (showAd && adCountdown > 0) {
      const timer = setTimeout(() => setAdCountdown(prev => prev - 1), 1000);
      return () => clearTimeout(timer);
    } else if (adCountdown === 0) {
      setShowAd(false);
    }
  }, [showAd, adCountdown]);

  // Topic Timer Logic (Countdown to Quiz)
  useEffect(() => {
    if (!showAd && course && activeTopicTimer > 0) {
      const timer = setInterval(() => {
        setActiveTopicTimer(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [showAd, course, activeTopicTimer]);

  useEffect(() => {
    if (!showAd && checkpointsRef.current.length > 0) {
      setupCheckpoints(checkpointsRef.current.filter(Boolean));
    }
  }, [showAd, setupCheckpoints]);

  const loadCourse = async () => {
    const { data } = await supabase.from('courses').select('*').eq('id', courseId).single();
    if (data) {
      setCourse(data);
      setActiveTopicTimer((data.duration || 15) * 60);
    }
  };

  const createSession = async () => {
    if (!profile) return;
    const { data } = await supabase
      .from('study_sessions')
      .insert({ user_id: profile.id, course_id: courseId })
      .select().single();
    if (data) setSessionId(data.id);
  };

  const handleProceedToQuiz = async () => {
    if (sessionId) {
      await supabase.from('study_sessions').update({
          engagement_score: Math.round(
            trackingData.scrollPercentage * 0.4 +
              (trackingData.activeTime / trackingData.totalTime) * 100 * 0.4 +
              (trackingData.checkpointsCompleted / 3) * 100 * 0.2
          ),
          scroll_percentage: trackingData.scrollPercentage,
          active_time: trackingData.activeTime,
          checkpoint_completed: trackingData.checkpointsCompleted,
        }).eq('id', sessionId);
      onComplete(sessionId);
    }
  };

  if (!course) return null;

  if (showAd) {
    return (
      <div className="fixed inset-0 bg-[#050505] flex items-center justify-center z-[100] p-6">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="max-w-md w-full text-center">
            <div className="glass-card rounded-[2.5rem] p-12 overflow-hidden relative">
               <div className="absolute top-0 left-0 w-full h-1 bg-brand/50" />
               <div className="w-20 h-20 bg-brand/10 rounded-2xl flex items-center justify-center mx-auto mb-8">
                  <Play className="w-8 h-8 text-brand fill-brand" />
               </div>
               <h2 className="text-3xl font-black font-jakarta mb-2 italic">Unlocking Material</h2>
               <p className="text-gray-500 font-bold text-sm mb-8 uppercase tracking-widest leading-relaxed">Preparation protocol active. <br /> Content visible in {adCountdown}s.</p>
               <div className="flex justify-center">
                  <div className="relative w-24 h-24">
                     <svg className="w-full h-full transform -rotate-90">
                        <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/5" />
                        <motion.circle 
                          cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" 
                          className="text-brand"
                          strokeDasharray="251.2"
                          animate={{ strokeDashoffset: 251.2 * (1 - adCountdown / 15) }}
                        />
                     </svg>
                     <span className="absolute inset-0 flex items-center justify-center text-2xl font-black italic">{adCountdown}</span>
                  </div>
               </div>
            </div>
        </motion.div>
      </div>
    );
  }

  const isProgramming = ['Computer Science', 'Programming', 'Web Dev', 'Data Structures'].includes(course.subject);

  return (
    <div className="min-h-screen bg-[#050505] text-white flex">
      {/* Reading SideBar */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.aside 
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            className="w-80 border-r border-white/5 bg-[#080808]/80 backdrop-blur-xl fixed lg:relative z-40 h-full overflow-y-auto pt-24 px-6 flex flex-col"
          >
             <div className="mb-8">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Current Operation</p>
                <h3 className="text-xl font-black font-jakarta italic tracking-tighter">{course.title}</h3>
             </div>

             <div className="flex-1 space-y-2">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">Topic Matrix</p>
                {course.content.sections.map((section, i) => (
                  <button key={i} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 group transition-colors text-left">
                     <div className="w-6 h-6 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-black group-hover:border-brand/50 group-hover:text-brand">
                        0{i+1}
                     </div>
                     <span className="text-sm font-bold text-gray-400 group-hover:text-white transition-colors">{section.title}</span>
                  </button>
                ))}
             </div>

             <div className="mt-auto py-8">
                <div className="p-4 rounded-2xl bg-brand/5 border border-brand/10">
                   <p className="text-[10px] font-black text-brand uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Zap className="w-3 h-3" />
                      Live Analytics
                   </p>
                   <div className="space-y-3">
                      <div className="flex justify-between text-[10px] font-bold">
                         <span className="text-gray-500 uppercase">Coverage</span>
                         <span>{trackingData.scrollPercentage}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                         <div className="h-full bg-brand transition-all" style={{ width: `${trackingData.scrollPercentage}%` }} />
                      </div>
                   </div>
                </div>
             </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <div className="flex-1 flex flex-col min-h-screen bg-[#050505]">
        {/* Header Ribbon */}
        <header className="fixed top-0 right-0 left-0 lg:left-auto lg:w-[calc(100%-320px)] h-24 bg-black/50 backdrop-blur-md border-b border-white/5 z-30 px-6 flex items-center justify-between">
            <div className="flex items-center gap-6">
                <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-white/5 rounded-lg transition-colors">
                  {isSidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                </button>
                <div className="h-10 w-[1px] bg-white/10 hidden md:block" />
                <button onClick={onBack} className="hidden md:flex items-center gap-2 text-gray-400 font-bold text-xs uppercase hover:text-white transition-colors">
                  <ArrowLeft className="w-4 h-4" /> Exit Mode
                </button>
            </div>

            <div className="flex items-center gap-8">
               <div className="hidden sm:flex flex-col items-end">
                  <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Protocol Timer</p>
                  <p className={`text-sm font-black italic tracking-tight ${activeTopicTimer < 60 ? 'text-brand animate-pulse' : 'text-white'}`}>
                    {Math.floor(activeTopicTimer / 60).toString().padStart(2, '0')}:{(activeTopicTimer % 60).toString().padStart(2, '0')} REAMAINING
                  </p>
               </div>

               <div className="h-12 w-[1px] bg-white/10 hidden sm:block" />

               <button 
                onClick={handleProceedToQuiz}
                disabled={!hasMetMinimumRequirements()}
                className="h-12 px-6 bg-brand rounded-xl text-[10px] font-black uppercase tracking-widest hover:scale-105 active:scale-95 disabled:opacity-30 disabled:grayscale transition-all shadow-lg shadow-brand/20"
               >
                 Initialize Validation →
               </button>
            </div>
        </header>

        {/* Reading Canvas */}
        <main ref={contentRef} className="pt-32 pb-40 px-6 lg:px-20 max-w-5xl mx-auto w-full">
           <div className="mb-16">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/30 text-[10px] font-black uppercase tracking-widest text-brand mb-6 transition-transform hover:scale-105">
                 <BookOpen className="w-3 h-3" /> {course.subject} Path
              </div>
              <h1 className="text-4xl md:text-6xl font-black font-jakarta tracking-tighter italic mb-8 uppercase leading-none">{course.title}</h1>
              <div className="w-20 h-2 bg-brand" />
           </div>

           <div className="space-y-20">
              {course.content.sections.map((section, index) => (
                <section 
                  key={index} 
                  ref={(el) => { if (el) checkpointsRef.current[index] = el; }}
                  className="checkpoint animate-[slide-up-fade_0.4s_ease-out]"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                   <div className="flex gap-6">
                      <div className="hidden md:flex flex-col items-center">
                         <div className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-xs font-black italic text-gray-500 bg-white/5">0{index + 1}</div>
                         <div className="flex-1 w-[1px] bg-white/5 mt-4" />
                      </div>
                      <div className="flex-1">
                         <h2 className="text-2xl font-black font-jakarta italic mb-6 text-white/90 uppercase tracking-tight flex items-center gap-3">
                            {section.title}
                            <ChevronRight className="w-5 h-5 text-brand" />
                         </h2>
                         <div className="prose prose-invert max-w-none">
                            <p className="text-gray-400 text-lg leading-relaxed font-medium whitespace-pre-line selection:bg-brand/30 selection:text-white">
                                {section.content}
                            </p>
                         </div>
                      </div>
                   </div>
                </section>
              ))}
           </div>

           {/* Code Sandbox Toggle */}
           <AnimatePresence>
              {isProgramming && (
                <motion.div 
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 overflow-hidden rounded-2xl glass-card shadow-2xl p-4 flex flex-col items-center"
                >
                   <p className="text-[9px] font-black uppercase text-brand tracking-[0.2em] mb-3 flex items-center gap-2">
                      <Terminal className="w-3 h-3" /> Code Vector Available
                   </p>
                   <button 
                    onClick={() => window.alert('Opening Integrated Sandbox...')}
                    className="h-12 px-8 bg-white/10 hover:bg-brand text-white rounded-xl text-xs font-black uppercase tracking-widest transition-all border border-white/10 hover:border-brand shadow-xl"
                   >
                     💻 Open Live Sandbox
                   </button>
                </motion.div>
              )}
           </AnimatePresence>
        </main>
      </div>
    </div>
  );
};