import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Subject } from '../../../lib/courseCatalog';
import { CodeSandbox } from './CodeSandbox';
import { useReadingTracker } from '../../../hooks/useReadingTracker';
import { EARNING_CONFIG } from '../../../lib/earningConstants';
import { UniversalVideoPlayer } from '../../../components/shared/UniversalVideoPlayer';
import { Sparkles, X, BrainCircuit, Type, MessageSquare } from 'lucide-react';
import { simplifyTextWithAI } from '../../../lib/quizGenerator';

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

const supportsSandbox = (subject: Subject) => ['Programming', 'DSA', 'Web'].includes(subject.badge);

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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSandbox, setShowSandbox] = useState(false);
  const [hasReachedBottom, setHasReachedBottom] = useState(false);
  const [highlightPopup, setHighlightPopup] = useState<HighlightPopup | null>(null);
  const [aiInsight, setAiInsight] = useState<{ text: string; explanation: string } | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // ── EARNING TRACKER ──────────────────────────────────────
  const tracker = useReadingTracker(sessionId);

  // Start tracking when the reading screen mounts
  useEffect(() => {
    if (sessionId) {
      tracker.startTracking();
    }
    return () => {
      tracker.stopTracking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  // Sync earning data up to parent for QuizEngine to use
  useEffect(() => {
    onEarningUpdate({
      readingPts: tracker.readingPts,
      verifiedMinutes: tracker.verifiedMinutes,
      qualityScore: tracker.qualityScore,
    });
  }, [tracker.readingPts, tracker.verifiedMinutes, tracker.qualityScore, onEarningUpdate]);

  useEffect(() => {
    if (!subject) return undefined;
    setTopicTimer(parseTimeToSeconds(subject.time));
    return undefined;
  }, [setTopicTimer, subject]);

  useEffect(() => {
    if (!subject) return undefined;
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
      if (!selection || selection.toString().trim().length === 0 || selection.rangeCount === 0) {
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
    setIsExplaining(true);
    setAiInsight({ text, explanation: 'Generating simple explanation...' });
    
    try {
      // Pass the user's education level if available, fallback to domainLabel
      const explanation = await simplifyTextWithAI(text, domainLabel);
      setAiInsight({ text, explanation });
    } catch (err) {
      setAiInsight({ text, explanation: 'Failed to simplify. Please try again.' });
    } finally {
      setIsExplaining(false);
    }
  };

  const handleScroll = () => {
    const node = containerRef.current;
    if (!node) return;
    if (node.scrollTop + node.clientHeight >= node.scrollHeight - 24) {
      setHasReachedBottom(true);
    }
  };

  const chapterDescriptions = useMemo(
    () =>
      subject?.chapters.map((chapter: any) => ({
        ...chapter,
        details: `${chapter.topics} This section connects the chapter to exam-style reasoning, revision cues, and concise examples so the learner can move from reading into recall.`,
      })) ?? [],
    [subject],
  );

  if (!subject) return null;

  return (
    <div className="absolute inset-0 z-[110] flex flex-col bg-[rgb(var(--bg-main))]">
      <div className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/10 bg-[rgb(var(--bg-card))]/90 px-4 backdrop-blur">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={onExit} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white">
            ←
          </button>
          <div className="min-w-0">
            <p className="truncate text-[10px] font-black uppercase tracking-[0.24em] text-brand">{domainLabel}</p>
            <p className="truncate text-sm font-black text-white">{subject.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* ── LIVE EARNINGS WIDGET ── */}
          {tracker.isTracking && (
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span className="text-xs font-black text-emerald-400">
                +{tracker.readingPts} pts
              </span>
              <span className="text-[10px] font-bold text-emerald-400/60">
                ({EARNING_CONFIG.PTS_PER_VERIFIED_MINUTE}/min)
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={async () => {
              if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
                setIsFullscreen(true);
              } else {
                await document.exitFullscreen();
                setIsFullscreen(false);
              }
            }}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-black text-white"
          >
            {isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          </button>
          {supportsSandbox(subject) && (
            <button type="button" onClick={() => setShowSandbox((prev) => !prev)} className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-black text-white">
              Code Sandbox
            </button>
          )}
          <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-black text-white">⏱ {formatTime(topicTimer)}</div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        {!isFullscreen && (
          <aside className="hidden w-72 shrink-0 border-r border-white/10 bg-black/20 p-5 lg:block">
            <div className="text-xs font-black uppercase tracking-[0.24em] text-gray-500">Module Content</div>
            <div className="mt-4 space-y-2">
              {subject.chapters.map((chapter: any, index: number) => (
                <div key={chapter.name} className={`rounded-2xl p-3 ${index === 0 ? 'bg-brand text-white' : 'bg-white/5 text-gray-400'}`}>
                  <div className="text-sm font-black">{chapter.name}</div>
                  <div className="mt-1 text-xs leading-relaxed opacity-80">{chapter.topics}</div>
                </div>
              ))}
            </div>

            {/* Sidebar earning stats */}
            {tracker.verifiedMinutes > 0 && (
              <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">Session Earnings</p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Verified Minutes</span>
                    <span className="font-black text-white">{tracker.verifiedMinutes}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Points Earned</span>
                    <span className="font-black text-emerald-400">{tracker.readingPts}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-400">Quality</span>
                    <span className="font-black text-white">{(tracker.qualityScore * 100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}

        <div ref={containerRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
          <div className="mx-auto max-w-4xl rounded-[32px] bg-white/5 p-6 md:p-8">
            <h1 className="font-jakarta text-3xl font-black text-white">{subject.name}</h1>
            <p className="mt-2 text-sm text-gray-400">
              {subject.badge} · {domainLabel} · {subject.pages} pages
            </p>

            <div className="mt-8 space-y-8">
              {chapterDescriptions.map((chapter: any, index: number) => (
                <section key={chapter.name} className="border-b border-white/10 pb-8 last:border-b-0">
                  <h3 className="text-xl font-black text-white">
                    {index + 1}. {chapter.name}
                  </h3>
                  
                  {chapter.video_url && (
                    <div className="mt-6 mb-8 group">
                      <UniversalVideoPlayer 
                        url={chapter.video_url} 
                        title={`${subject.name} - ${chapter.name}`}
                        onPlay={() => tracker.setVideoPlaying(true)}
                        onPause={() => tracker.setVideoPlaying(false)}
                      />
                    </div>
                  )}

                  <p className="mt-3 text-sm leading-7 text-gray-300">{chapter.details}</p>
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>

      {highlightPopup && (
        <div className="pointer-events-none fixed z-[130] -translate-x-1/2 -translate-y-full" style={{ left: highlightPopup.x, top: highlightPopup.y }}>
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-[rgb(var(--bg-card))] px-3 py-2 shadow-xl shadow-brand/10">
            <button 
              type="button" 
              onClick={() => handleSimplify(highlightPopup.text)} 
              className="rounded-full bg-brand px-4 py-1.5 text-xs font-black text-white flex items-center gap-2 hover:scale-105 transition-transform"
            >
              <Sparkles className="w-3 h-3" /> Simplify
            </button>
            <div className="w-px h-4 bg-white/10 mx-1" />
            <button
              type="button"
              onClick={() => {
                const utterance = new SpeechSynthesisUtterance(highlightPopup.text);
                window.speechSynthesis.cancel();
                window.speechSynthesis.speak(utterance);
              }}
              className="p-2 rounded-full hover:bg-white/5 transition-colors"
              title="Speak text"
            >
              <Type className="w-4 h-4 text-gray-400" />
            </button>
          </div>
        </div>
      )}

      {/* ── AI INSIGHT DRAWER ── */}
      {aiInsight && (
        <div className="fixed inset-x-0 bottom-0 z-[150] p-4 md:p-6 animate-in slide-in-from-bottom-full duration-500">
           <div className="mx-auto max-w-2xl bg-[#0A0A0A]/95 border border-white/10 backdrop-blur-xl rounded-[2.5rem] shadow-[0_-20px_40px_rgba(0,0,0,0.5)] overflow-hidden">
              <div className="p-1 border-b border-white/5 bg-white/[0.02] flex justify-between items-center px-6 py-4">
                 <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-brand/20 flex items-center justify-center border border-brand/30">
                       <BrainCircuit className="w-5 h-5 text-brand" />
                    </div>
                    <div>
                       <h4 className="text-xs font-black text-white uppercase tracking-widest">AI Simple Insight</h4>
                       <p className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">Adapted for {domainLabel} Level</p>
                    </div>
                 </div>
                 <button 
                   onClick={() => setAiInsight(null)}
                   className="p-2 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all"
                 >
                    <X className="w-5 h-5" />
                 </button>
              </div>

              <div className="p-8 space-y-6">
                 <div>
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2 flex items-center gap-2">
                       <MessageSquare className="w-3 h-3" /> Selected Phrase
                    </p>
                    <p className="text-sm italic text-gray-400 bg-white/5 p-4 rounded-2xl border border-white/5 font-medium leading-relaxed">
                       "{aiInsight.text}"
                    </p>
                 </div>

                 <div className="relative">
                    <p className="text-[10px] font-black text-brand uppercase tracking-widest mb-3 flex items-center gap-2">
                       <Sparkles className="w-3 h-3" /> Simple Explanation
                    </p>
                    <div className={`text-base text-white font-medium leading-relaxed animate-in fade-in slide-in-from-left-4 ${isExplaining ? 'opacity-50' : 'opacity-100'}`}>
                       {aiInsight.explanation}
                       {isExplaining && (
                         <div className="mt-4 flex gap-1">
                            {[0, 1, 2].map(i => <div key={i} className="w-1.5 h-1.5 rounded-full bg-brand animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
                         </div>
                       )}
                    </div>
                 </div>

                 <div className="pt-4 flex justify-end">
                    <button 
                      onClick={() => setAiInsight(null)}
                      className="px-6 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all"
                    >
                       Got it, thanks!
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {showSandbox && supportsSandbox(subject) && (
        <div className="absolute inset-x-0 bottom-0 z-[120] px-4 md:px-6">
          <CodeSandbox />
        </div>
      )}

      <div className="border-t border-white/10 bg-[rgb(var(--bg-card))]/90 p-4 backdrop-blur">
        {/* Mobile earning bar */}
        {tracker.isTracking && (
          <div className="sm:hidden flex items-center justify-center gap-2 mb-3 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs font-black text-emerald-400">+{tracker.readingPts} pts earned</span>
          </div>
        )}
        {(hasReachedBottom || topicTimer === 0) && (
          <button type="button" onClick={onFinish} className="w-full rounded-2xl bg-brand px-6 py-4 text-sm font-black text-white">
            Take Quiz →
          </button>
        )}
      </div>
    </div>
  );
};
