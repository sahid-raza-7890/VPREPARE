import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Users, GraduationCap, ArrowRight, BookOpen, Brain, CheckCircle2, Trophy, ChevronRight } from 'lucide-react';
import { DeepAurora } from '../../components/ui/DeepAurora';
import { supabase } from '../../lib/supabase';
import fullLogo from '../../assets/vprepare-full.jpg';

interface LandingViewProps {
  onGetStarted: () => void;
}

const LOGO = (
  <div className="flex items-center">
    <img 
      src={fullLogo} 
      alt="VPREPARE" 
      className="h-8 sm:h-10 w-auto object-contain hover:scale-105 transition-transform duration-300"
    />
  </div>
);

// Animated counter hook
function useCountUp(target: number, duration = 2000) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const startedVal = useRef<number>(-1);

  useEffect(() => {
    // If target hasn't changed and we already started, skip
    if (startedVal.current === target) return;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        startedVal.current = target;
        const start = performance.now();
        const animate = (now: number) => {
          const progress = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.floor(eased * target));
          if (progress < 1) requestAnimationFrame(animate);
          else setCount(target);
        };
        requestAnimationFrame(animate);
      }
    }, { threshold: 0.1 });

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, duration]);

  return { count, ref };
}

// Global fetch for total users count
// Global fetch for total users count with Real-time sync
function useTotalUsers(fallback = 0) {
  const [total, setTotal] = useState(fallback);
  const fetchCount = async () => {
    const { count, error } = await supabase.from('profiles').select('id', { count: 'exact', head: true });
    if (!error && count !== null) setTotal(count);
  };

  useEffect(() => {
    fetchCount();
    const sub = supabase.channel('count_users').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => fetchCount()).subscribe();
    return () => { supabase.removeChannel(sub); };
  }, []);
  return total;
}

function useTotalCourses(fallback = 0) {
  const [total, setTotal] = useState(fallback);
  const fetchCount = async () => {
    const { count, error } = await supabase.from('courses').select('id', { count: 'exact', head: true });
    if (!error && count !== null) setTotal(count);
  };

  useEffect(() => {
    fetchCount();
    const sub = supabase.channel('count_courses').on('postgres_changes', { event: '*', schema: 'public', table: 'courses' }, () => fetchCount()).subscribe();
    return () => { supabase.removeChannel(sub); };
  }, []);
  return total;
}

function useTotalQuestions(fallback = 0) {
  const [total, setTotal] = useState(fallback);
  const fetchCount = async () => {
    const { count, error } = await supabase.from('questions').select('id', { count: 'exact', head: true });
    if (!error && count !== null) setTotal(count);
  };

  useEffect(() => {
    fetchCount();
    const sub = supabase.channel('count_questions').on('postgres_changes', { event: '*', schema: 'public', table: 'questions' }, () => fetchCount()).subscribe();
    return () => { supabase.removeChannel(sub); };
  }, []);
  return total;
}

const subjects = [
  { name: 'Mathematics', icon: '📐', color: '#3b82f6' },
  { name: 'Physics', icon: '🔬', color: '#8b5cf6' },
  { name: 'Chemistry', icon: '⚗️', color: '#10b981' },
  { name: 'Biology', icon: '🧬', color: '#ec4899' },
  { name: 'English', icon: '📝', color: '#f59e0b' },
  { name: 'Computer Science', icon: '💻', color: '#06b6d4' },
];

const howItWorks = [
  {
    step: '01',
    icon: BookOpen,
    title: 'Pick Your Subject',
    description: 'Choose from School (Class 1–10), Intermediate, or College. We have your exact syllabus.',
    color: '#3b82f6',
  },
  {
    step: '02',
    icon: Brain,
    title: 'Study at Your Pace',
    description: 'Read chapter-wise content with clear explanations, examples, and practice questions.',
    color: '#8b5cf6',
  },
  {
    step: '03',
    icon: CheckCircle2,
    title: 'Take Quick Quizzes',
    description: '10-question quizzes after each chapter test what you actually learned. Score 7/10 to pass.',
    color: '#10b981',
  },
  {
    step: '04',
    icon: Trophy,
    title: 'Track Your Progress',
    description: 'See your scores, streaks, and improvement over time. Compete with friends on the leaderboard.',
    color: '#f59e0b',
  },
];

const features = [
  {
    icon: '🎯',
    title: 'Your Exact Syllabus',
    description: 'CBSE, ICSE, or any state board — we match your textbook chapter by chapter.',
    tag: 'Personalized',
  },
  {
    icon: '🧠',
    title: 'Smart Revision',
    description: 'Spaced repetition reminds you to revise topics just before you forget them.',
    tag: 'Science-backed',
  },
  {
    icon: '⚡',
    title: 'Daily Challenges',
    description: 'Quick brain-teasers every morning to keep your mind sharp and build streaks.',
    tag: 'Fun',
  },
  {
    icon: '📊',
    title: 'Real Progress Tracking',
    description: 'Not just marks — we measure understanding, consistency, and genuine learning.',
    tag: 'Transparent',
  },
  {
    icon: '🎬',
    title: 'Historical Scenarios',
    description: 'Short videos showing how technology evolved — from ARPANET to smartphones.',
    tag: 'Visual',
  },
  {
    icon: '🏆',
    title: 'Leaderboard & Arena',
    description: 'Compete with students in your class. Challenge friends to quiz battles.',
    tag: 'Social',
  },
];


export function LandingView({ onGetStarted }: LandingViewProps) {
  const dbUserCount = useTotalUsers(0);
  const dbCourseCount = useTotalCourses(0);
  const dbQuestionCount = useTotalQuestions(0);
  const students = useCountUp(dbUserCount);
  const courses = useCountUp(dbCourseCount);
  const questions = useCountUp(dbQuestionCount);

  return (
    <div className="bg-[#050505] text-white overflow-x-hidden">
      <DeepAurora />

      {/* Navigation */}
      <nav className="fixed top-0 left-0 w-full z-50 px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between backdrop-blur-md border-b border-white/5 bg-black/40">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
          {LOGO}
        </motion.div>
        <button onClick={onGetStarted} className="h-10 px-5 sm:px-6 bg-brand rounded-xl text-xs font-black hover:scale-105 transition-transform shadow-[0_4px_20px_rgba(var(--brand-rgb),0.3)] min-h-[44px]">
          Log In
        </button>
      </nav>

      <main className="relative z-10">

        {/* ═══ HERO ═══ */}
        <section className="min-h-[100dvh] pt-28 sm:pt-36 pb-10 sm:pb-20 px-4 sm:px-6 flex flex-col items-center justify-center text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full border border-brand/30 bg-brand/10 text-[10px] font-black uppercase tracking-widest text-brand mb-6 sm:mb-8">
            <Sparkles className="w-3 h-3 sm:w-4 sm:h-4" /> Free for all students
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black font-jakarta tracking-tight mb-5 sm:mb-8 max-w-4xl leading-[1.1]"
          >
            Study smarter. <br className="hidden sm:block" />
            <span className="bg-gradient-to-r from-brand via-blue-400 to-emerald-400 bg-clip-text text-transparent">
              Actually remember it.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-gray-400 text-base sm:text-lg md:text-xl max-w-2xl mb-8 sm:mb-12 leading-relaxed px-2"
          >
            VPREPARE helps you learn your school and college syllabus with chapter-wise notes,
            quizzes, smart revision, and daily practice — all in one place.{' '}
            <span className="text-brand font-bold">Earn real money</span> as you learn and top the leaderboard.
          </motion.p>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full sm:w-auto px-4 sm:px-0">
            <button onClick={onGetStarted} className="h-14 sm:h-16 px-8 sm:px-10 bg-brand rounded-2xl text-sm sm:text-base font-black hover:scale-[1.03] transition-all shadow-[0_8px_32px_rgba(var(--brand-rgb),0.4)] flex items-center justify-center gap-2 min-h-[44px]">
              Start Learning <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            <button
              onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
              className="h-14 sm:h-16 px-8 sm:px-10 border border-white/10 bg-white/5 rounded-2xl text-sm sm:text-base font-bold hover:bg-white/10 transition-all backdrop-blur-md min-h-[44px]"
            >
              See how it works ↓
            </button>
          </motion.div>

          {/* Subject Chips */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-12 sm:mt-16 flex flex-wrap justify-center gap-2 sm:gap-3 max-w-2xl px-2"
          >
            {subjects.map((s) => (
              <div
                key={s.name}
                className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl border border-white/10 bg-white/5 text-xs sm:text-sm font-bold text-gray-300 hover:bg-white/10 transition-all cursor-default"
              >
                <span>{s.icon}</span>
                <span>{s.name}</span>
              </div>
            ))}
          </motion.div>

          {/* Trust badges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="mt-8 sm:mt-12 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-gray-600"
          >
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold">
              <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 text-amber-500" />
              <span>100% Free</span>
            </div>
            <div className="w-px h-4 bg-white/10" />
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold">
              <Users className="w-3 h-3 sm:w-4 sm:h-4 text-brand" />
              <span>{dbUserCount}+ students</span>
            </div>
            <div className="w-px h-4 bg-white/10" />
            <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold">
              <GraduationCap className="w-3 h-3 sm:w-4 sm:h-4 text-emerald-400" />
              <span>CBSE, ICSE & State Boards</span>
            </div>
          </motion.div>
        </section>

        {/* ═══ ANIMATED STATS ═══ */}
        <section className="py-12 sm:py-20 px-4 sm:px-6 border-t border-white/5 bg-black/30">
          <div className="max-w-4xl mx-auto grid grid-cols-3 gap-4 sm:gap-8">
            <div ref={students.ref} className="text-center">
              <p className="text-2xl sm:text-4xl md:text-5xl font-black text-white">{students.count.toLocaleString()}+</p>
              <p className="text-[9px] sm:text-xs font-bold text-gray-500 mt-1 sm:mt-2">Students learning</p>
            </div>
            <div ref={courses.ref} className="text-center">
              <p className="text-2xl sm:text-4xl md:text-5xl font-black text-brand">{courses.count}+</p>
              <p className="text-[9px] sm:text-xs font-bold text-gray-500 mt-1 sm:mt-2">Courses available</p>
            </div>
            <div ref={questions.ref} className="text-center">
              <p className="text-2xl sm:text-4xl md:text-5xl font-black text-emerald-400">{questions.count.toLocaleString()}+</p>
              <p className="text-[9px] sm:text-xs font-bold text-gray-500 mt-1 sm:mt-2">Quiz questions</p>
            </div>
          </div>
        </section>

        {/* ═══ HOW IT WORKS ═══ */}
        <section id="how-it-works" className="py-16 sm:py-32 px-4 sm:px-6 border-t border-white/5">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 sm:mb-20">
              <p className="text-[10px] sm:text-xs font-black text-brand uppercase tracking-widest mb-3">Simple & effective</p>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-black font-jakarta tracking-tight">How VPREPARE works</h2>
              <p className="text-gray-500 text-sm sm:text-base mt-3 max-w-xl mx-auto">Four steps from opening the app to genuinely understanding your syllabus.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {howItWorks.map((item, i) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={i}
                    whileHover={{ y: -8 }}
                    className="relative rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 sm:p-8 group transition-all"
                  >
                    <div className="absolute inset-0 rounded-[2rem] opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: `radial-gradient(circle at top, ${item.color}10, transparent 60%)` }} />
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-6">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${item.color}15` }}>
                          <Icon className="w-5 h-5" style={{ color: item.color }} />
                        </div>
                        <span className="text-xl font-black text-white/10">{item.step}</span>
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-white mb-2">{item.title}</h3>
                      <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{item.description}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ═══ FEATURES ═══ */}
        <section className="py-16 sm:py-32 px-4 sm:px-6 border-t border-white/5 bg-black/20">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 sm:mb-20">
              <p className="text-[10px] sm:text-xs font-black text-emerald-400 uppercase tracking-widest mb-3">Everything you need</p>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-black font-jakarta tracking-tight">Built for real students</h2>
              <p className="text-gray-500 text-sm sm:text-base mt-3 max-w-xl mx-auto">Not just another notes app. VPREPARE is designed to help you actually understand and remember.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {features.map((f, i) => (
                <motion.div key={i} whileHover={{ y: -4 }} className="group rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-6 sm:p-8 transition-all">
                  <div className="flex items-start justify-between mb-4 sm:mb-6">
                    <span className="text-3xl sm:text-4xl">{f.icon}</span>
                    <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border border-white/10 bg-white/5 text-gray-500">{f.tag}</span>
                  </div>
                  <h4 className="text-base sm:text-lg font-black text-white mb-2">{f.title}</h4>
                  <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{f.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ WHY VPREPARE ═══ */}
        <section className="py-16 sm:py-32 px-4 sm:px-6 border-t border-white/5">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12 sm:mb-16">
              <p className="text-[10px] sm:text-xs font-black text-amber-400 uppercase tracking-widest mb-3">Why VPREPARE</p>
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-black font-jakarta tracking-tight">Built different from day one</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              {[
                { icon: '🧠', title: 'AI-Powered Quizzes', desc: 'Our AI generates unique questions from your course content — no memorizing answer keys.' },
                { icon: '🔥', title: 'Streak & Rewards', desc: 'Earn V-Coins for every quiz, revision, and challenge. Stay consistent, get rewarded.' },
                { icon: '📊', title: 'Spaced Repetition', desc: 'Automatic revision scheduling on Day 1, 3, and 7 so you actually retain what you study.' },
              ].map((item, i) => (
                <motion.div key={i} whileHover={{ y: -5 }} className="rounded-[2rem] border border-white/10 bg-white/[0.03] backdrop-blur-sm p-6 sm:p-8">
                  <span className="text-4xl block mb-4">{item.icon}</span>
                  <h4 className="text-base sm:text-lg font-black text-white mb-2">{item.title}</h4>
                  <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{item.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ CTA ═══ */}
        <section className="py-16 sm:py-32 px-4 sm:px-6 text-center overflow-hidden relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-96 bg-brand/5 blur-[150px]" />
          <div className="relative z-10 max-w-3xl mx-auto glass-card rounded-[2rem] sm:rounded-[3rem] p-8 sm:p-12 lg:p-16 border-brand/20 shadow-2xl shadow-brand/10">
            <GraduationCap className="w-10 h-10 sm:w-12 sm:h-12 text-brand mx-auto mb-6" />
            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black font-jakarta mb-4 sm:mb-6 leading-tight tracking-tight">
              Ready to study better?
            </h2>
            <p className="text-gray-400 text-sm sm:text-base mb-8 sm:mb-10 max-w-md mx-auto">
              Join students who are actually understanding their subjects, not just reading them.
            </p>
            <button onClick={onGetStarted} className="h-14 sm:h-16 px-8 sm:px-12 bg-brand text-white font-black text-sm sm:text-base rounded-2xl hover:scale-105 active:scale-95 transition-all shadow-[0_8px_32px_rgba(var(--brand-rgb),0.4)] min-h-[44px] flex items-center justify-center gap-2 mx-auto">
              Create Free Account <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>

          </div>
        </section>

        {/* ═══ FOOTER ═══ */}
        <footer className="py-10 sm:py-16 px-4 sm:px-6 border-t border-white/5 text-center">
          <div className="mb-6 flex justify-center">{LOGO}</div>
          <p className="text-gray-600 text-[10px] sm:text-xs font-bold mb-4">India's learning platform for students who want to actually understand.</p>
          <div className="flex flex-wrap justify-center gap-4 sm:gap-8 mb-6 text-gray-500 text-[10px] sm:text-xs font-bold">
            <button className="hover:text-white transition-colors min-h-[44px]">About</button>
            <button className="hover:text-white transition-colors min-h-[44px]">Privacy</button>
            <button className="hover:text-white transition-colors min-h-[44px]">Terms</button>
            <button className="hover:text-white transition-colors min-h-[44px]">Contact</button>
          </div>
          <p className="text-gray-700 text-[9px] sm:text-[10px] font-bold">© 2026 VPREPARE. Made with ❤️ for Indian students.</p>
        </footer>
      </main>
    </div>
  );
}
