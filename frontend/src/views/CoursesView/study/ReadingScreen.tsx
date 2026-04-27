import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, BrainCircuit, Rocket, Lightbulb, BookOpen, Layers } from 'lucide-react';
import { simplifyTextWithAI } from '../../../lib/quizGenerator';
import { useLesson } from '../../../hooks/useLesson';
import { Mermaid } from '../../../components/shared/Mermaid';
import { motion, AnimatePresence } from 'framer-motion';
import { useReadingTracker } from '../../../hooks/useReadingTracker';
import { UniversalVideoPlayer } from '../../../components/shared/UniversalVideoPlayer';
import { Unit, Subject } from '../../../lib/courseCatalog';
import ReactMarkdown from 'react-markdown';

interface HighlightPopup {
  text: string;
  x: number;
  y: number;
}

interface ReadingScreenProps {
  subject: Subject | null;
  domainLabel: string;
  setTopicTimer: (value: number | ((prev: number) => number)) => void;
  topicTimer: number;
  sessionId: string | null;
  onEarningUpdate: (data: { readingPts: number; verifiedMinutes: number; qualityScore: number }) => void;
  onExit: () => void;
  onFinish: () => void;
}

const parseTimeToSeconds = (time: string) => {
  const hours = Number(time.match(/(\d+)\s*h/i)?.[1] ?? 0);
  const minutes = Number(time.match(/(\d+)\s*m/i)?.[1] ?? 0);
  return hours * 3600 + minutes * 60 || 300;
};

const formatTime = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;


export const ReadingScreen: React.FC<ReadingScreenProps> = ({
  subject,
  domainLabel,
  setTopicTimer,
  topicTimer,
  sessionId,
  onEarningUpdate,
  onExit,
  onFinish,
}) => {
  const [hasReachedBottom, setHasReachedBottom] = useState(false);
  const [highlightPopup, setHighlightPopup] = useState<HighlightPopup | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const tracker = useReadingTracker(sessionId);

  useEffect(() => {
    if (sessionId) tracker.startTracking();
    return () => tracker.stopTracking();
  }, [sessionId]);

  useEffect(() => {
    onEarningUpdate({
      readingPts: tracker.readingPts,
      verifiedMinutes: tracker.verifiedMinutes,
      qualityScore: tracker.qualityScore,
    });
  }, [tracker.readingPts, tracker.verifiedMinutes, tracker.qualityScore, onEarningUpdate]);

  useEffect(() => {
    if (!subject) return;
    const totalMinutes = subject.units.reduce((acc, u) => acc + (u.estimated_minutes || 0), 0);
    setTopicTimer(totalMinutes > 0 ? totalMinutes * 60 : parseTimeToSeconds(subject.time));
  }, [setTopicTimer, subject]);

  useEffect(() => {
    if (!subject) return;
    const timer = window.setInterval(() => {
      setTopicTimer((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          onFinish();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [onFinish, setTopicTimer, subject]);

  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      if (!selection || selection.toString().trim().length === 0) {
        setHighlightPopup(null);
        return;
      }
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      setHighlightPopup({ text: selection.toString().trim(), x: rect.left + rect.width / 2, y: rect.top - 14 });
    };
    document.addEventListener('selectionchange', handleSelection);
    return () => document.removeEventListener('selectionchange', handleSelection);
  }, []);

  const handleSimplify = async (text: string) => {
    setHighlightPopup(null);
    try {
      const explanation = await simplifyTextWithAI(text, domainLabel);
      alert(explanation); // Simplified for now since aiInsight drawer was removed
    } catch (err) {
      console.error('Failed to simplify.');
    }
  };

  const handleScroll = () => {
    const node = containerRef.current;
    if (node && node.scrollTop + node.clientHeight >= node.scrollHeight - 24) {
      setHasReachedBottom(true);
    }
  };

  const unitDescriptions = useMemo(() => 
    subject?.units.map((unit: Unit) => ({
      ...unit,
      details: `${unit.topics} This unit guide covers core principles through cognitive analogies and technical logic stacks.`
    })) ?? []
  , [subject]);

  if (!subject) return null;

  return (
    <div className="absolute inset-0 z-[110] flex flex-col bg-[rgb(var(--bg-main))]">
      <div className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/10 bg-[rgb(var(--bg-card))]/90 px-4 backdrop-blur">
        <div className="flex min-w-0 items-center gap-3">
          <button onClick={onExit} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">←</button>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-black uppercase tracking-[0.24em] text-brand">{domainLabel}</p>
            <p className="truncate text-sm font-black text-white">{subject.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {tracker.isTracking && (
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
              <span className="text-xs font-black text-emerald-400">+{tracker.readingPts} pts</span>
            </div>
          )}
          <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-black text-white">
            ⏱ {subject.units.reduce((acc, u) => acc + (u.estimated_minutes || 0), 0) || Math.floor(topicTimer / 60)} Min Read
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-black/20 p-5 lg:block overflow-y-auto">
          <div className="text-xs font-black uppercase tracking-[0.24em] text-gray-500">Unit Blueprint</div>
          <div className="mt-4 space-y-2">
            {subject.units.map((unit: Unit, index: number) => (
              <div key={unit.name} className="rounded-2xl p-4 bg-white/5 border border-white/5">
                <div className="text-[10px] font-black text-brand mb-1 uppercase tracking-widest">Unit {index + 1}</div>
                <div className="text-sm font-black text-white mb-1">{unit.name}</div>
                <div className="text-[10px] leading-relaxed text-gray-500">{unit.topics}</div>
              </div>
            ))}
          </div>
        </aside>

        <div ref={containerRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto p-4 md:p-10">
          <div className="mx-auto max-w-4xl space-y-16">
            {unitDescriptions.map((unit: any) => (
              <section key={unit.name} className="bg-white/[0.03] rounded-[3rem] border border-white/10 p-8 md:p-12">
                 <div className="flex items-center gap-4 mb-10">
                   <div className="w-14 h-14 rounded-2xl bg-brand/20 flex items-center justify-center text-brand border border-brand/30 shadow-[0_0_20px_rgba(var(--brand-rgb),0.2)] shrink-0">
                     <Rocket className="w-7 h-7" />
                   </div>
                   <h2 className="text-3xl md:text-5xl font-black text-white leading-tight py-6 uppercase">
                     {unit.name}
                   </h2>
                </div>
                
                {unit.video_url && (
                  <div className="mb-10 group">
                    <UniversalVideoPlayer 
                      url={unit.video_url} 
                      title={`${subject.name} - ${unit.name}`}
                      onPlay={() => tracker.setVideoPlaying(true)}
                      onPause={() => tracker.setVideoPlaying(false)}
                    />
                  </div>
                )}

                <p className="text-base leading-relaxed text-gray-400 mb-12 border-l-2 border-brand/20 pl-6 italic">
                   {unit.details}
                </p>

                <div className="space-y-12">
                   {unit.content_markdown ? (
                     <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-headings:text-white prose-strong:text-brand">
                       <ReactMarkdown>{unit.content_markdown}</ReactMarkdown>
                     </div>
                   ) : (
                     unit.topicsList?.map((topic: any, tIdx: number) => (
                       <TopicRenderer key={tIdx} topic={topic} courseId={String(subject.id)} />
                     ))
                   )}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>

      {/* FOOTER ACTION */}
      <div className="border-t border-white/10 bg-[rgb(var(--bg-card))]/90 p-4 backdrop-blur">
        {(hasReachedBottom || topicTimer === 0) && (
          <button onClick={onFinish} className="mx-auto block max-w-sm w-full rounded-2xl bg-brand px-6 py-4 text-sm font-black text-white shadow-lg shadow-brand/20 hover:scale-[1.02] active:scale-[0.98] transition-all">
            Unlock Subject Quiz →
          </button>
        )}
      </div>

      {/* AI INSIGHT OVERLAYS */}
      <AnimatePresence>
        {highlightPopup && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="fixed z-[130] -translate-x-1/2 -translate-y-full px-3 py-2 rounded-full border border-white/10 bg-[rgb(var(--bg-card))] shadow-2xl" style={{ left: highlightPopup.x, top: highlightPopup.y }}>
             <button onClick={() => handleSimplify(highlightPopup.text)} className="bg-brand px-4 py-1.5 rounded-full text-xs font-black text-white flex items-center gap-2">
               <Sparkles className="w-3 h-3" /> Simplify
             </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const TopicRenderer: React.FC<{ topic: any, courseId: string }> = ({ topic, courseId }) => {
  const { lesson, isLoading } = useLesson(courseId, topic.topic_title);

  return (
    <div className="relative rounded-[2.5rem] border border-white/5 bg-black/40 p-6 md:p-10 transition-all hover:bg-black/60 mb-8 last:mb-0 overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
         <BrainCircuit className="w-24 h-24 text-brand" />
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 relative z-10">
        <div className="flex items-center gap-5">
          <span className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-xs font-black text-gray-500 border border-white/5 shadow-inner">
            {topic.topic_number}
          </span>
          <div>
            <p className="text-[10px] font-black text-brand uppercase tracking-[0.2em] mb-1">Architecture Topic</p>
            <h4 className="text-xl md:text-2xl font-black text-white leading-tight">{topic.topic_title}</h4>
          </div>
        </div>
        <div className="flex items-center gap-3">
           <span className={`text-[10px] font-black px-4 py-2 rounded-full border ${
             topic.lai_dimension === 'E' ? 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5' :
             topic.lai_dimension === 'Q' ? 'border-amber-500/30 text-amber-400 bg-amber-500/5' :
             topic.lai_dimension === 'C' ? 'border-blue-500/30 text-blue-400 bg-blue-500/5' :
             'border-purple-500/30 text-purple-400 bg-purple-500/5'
           }`}>
             {topic.lai_dimension === 'E' ? 'Engagement' : topic.lai_dimension === 'Q' ? 'Quiz Critical' : topic.lai_dimension === 'C' ? 'Consistency' : 'Retention'}
           </span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-12 gap-4">
             <div className="w-12 h-12 border-4 border-brand/20 border-t-brand rounded-full animate-spin" />
             <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 animate-pulse">Syncing AI Framework...</p>
          </motion.div>
        ) : lesson ? (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700 relative z-10">
             <div className="relative overflow-hidden rounded-3xl bg-brand/5 border border-brand/20 p-8 italic shadow-[inset_0_0_40px_rgba(var(--brand-rgb),0.05)]">
                <Sparkles className="absolute -top-3 -right-3 w-16 h-16 text-brand/10" />
                <p className="text-lg md:text-xl font-medium text-brand leading-relaxed">
                   "{lesson.content_json.hook}"
                </p>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 hover:border-orange-500/20 hover:bg-orange-500/[0.02] transition-all">
                   <div className="flex items-center gap-3 mb-4">
                      <span className="text-2xl">🇮🇳</span>
                      <h5 className="text-[10px] font-black uppercase tracking-widest text-orange-400">{lesson.content_json.analogies.primary_cultural.theme}</h5>
                   </div>
                   <p className="text-sm leading-relaxed text-gray-300 font-medium">{lesson.content_json.analogies.primary_cultural.story}</p>
                </div>
                <div className="p-8 rounded-[2rem] bg-white/[0.02] border border-white/5 hover:border-blue-500/20 hover:bg-blue-500/[0.02] transition-all">
                   <div className="flex items-center gap-3 mb-4">
                      <Layers className="w-5 h-5 text-blue-400" />
                      <h5 className="text-[10px] font-black uppercase tracking-widest text-blue-400">{lesson.content_json.analogies.universal_fallback.theme}</h5>
                   </div>
                   <p className="text-sm leading-relaxed text-gray-300 font-medium">{lesson.content_json.analogies.universal_fallback.story}</p>
                </div>
             </div>

             <div className="space-y-6">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-gray-500 border-b border-white/5 pb-2">Technical Bridge</h5>
                <div className="flex flex-wrap gap-3">
                   {lesson.content_json.technical_bridge.map((b: any, bi: number) => (
                      <div key={bi} className="px-5 py-3 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center gap-3 group/bridge hover:border-brand/30 transition-all">
                         <span className="text-xs font-bold text-gray-500 italic whitespace-nowrap">{b.analogy_element}</span>
                         <div className="w-4 h-px bg-white/10" />
                         <span className="text-xs font-black text-white uppercase tracking-widest">{b.technical_term}</span>
                      </div>
                   ))}
                </div>
             </div>

             <div className="space-y-4">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-gray-500">Formal Definition</h5>
                <div className="p-8 rounded-3xl bg-white/[0.02] border-l-4 border-brand text-gray-200 text-lg leading-relaxed font-serif shadow-xl">
                   {lesson.content_json.formal_definition}
                </div>
             </div>

             <div className="space-y-6">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-gray-500 flex items-center gap-2">
                   <Layers className="w-4 h-4" /> System Visualization
                </h5>
                <Mermaid chart={lesson.content_json.mermaid_diagram} />
             </div>

             <div className="space-y-6">
                <h5 className="text-[10px] font-black uppercase tracking-widest text-gray-500">Execution Steps</h5>
                <div className="space-y-4">
                   {lesson.content_json.step_by_step_logic.map((step: string, si: number) => (
                      <div key={si} className="flex gap-6 p-6 rounded-[2rem] bg-white/[0.02] border border-white/5 items-center hover:bg-white/[0.04] transition-all">
                         <span className="text-xs font-black text-brand bg-brand/10 w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-brand/20 shadow-lg shadow-brand/5">{si + 1}</span>
                         <p className="text-base text-gray-200 font-medium leading-relaxed">{step}</p>
                      </div>
                   ))}
                </div>
             </div>
          </motion.div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-12 rounded-[2.5rem] bg-white/[0.01] border border-dashed border-white/10 text-center">
             <BookOpen className="w-16 h-16 text-gray-800 mx-auto mb-6" />
             <h5 className="text-xl font-bold text-gray-600">Cognitive Blueprint Only</h5>
             <p className="text-sm text-gray-700 mt-2 max-w-md mx-auto">
               The AI Architect is waiting for extraction clearance. Review the syllabus objective below.
             </p>
             <div className="mt-10 p-8 bg-white/[0.02] rounded-3xl text-left border border-white/5">
                <div className="flex items-center gap-2 mb-4">
                   <Lightbulb className="w-4 h-4 text-emerald-400" />
                   <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Target Objective</span>
                </div>
                <p className="text-base text-gray-400 leading-relaxed italic border-l-2 border-white/10 pl-6">
                   "{topic.learning_objective}"
                </p>
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
