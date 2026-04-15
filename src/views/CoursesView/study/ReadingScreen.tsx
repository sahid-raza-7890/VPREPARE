import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Subject } from '../../../lib/courseCatalog';
import { CodeSandbox } from './CodeSandbox';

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
  onExit,
  onFinish,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSandbox, setShowSandbox] = useState(false);
  const [hasReachedBottom, setHasReachedBottom] = useState(false);
  const [highlightPopup, setHighlightPopup] = useState<HighlightPopup | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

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

  const handleScroll = () => {
    const node = containerRef.current;
    if (!node) return;
    if (node.scrollTop + node.clientHeight >= node.scrollHeight - 24) {
      setHasReachedBottom(true);
    }
  };

  const chapterDescriptions = useMemo(
    () =>
      subject?.chapters.map((chapter) => ({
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
              {subject.chapters.map((chapter, index) => (
                <div key={chapter.name} className={`rounded-2xl p-3 ${index === 0 ? 'bg-brand text-white' : 'bg-white/5 text-gray-400'}`}>
                  <div className="text-sm font-black">{chapter.name}</div>
                  <div className="mt-1 text-xs leading-relaxed opacity-80">{chapter.topics}</div>
                </div>
              ))}
            </div>
          </aside>
        )}

        <div ref={containerRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
          <div className="mx-auto max-w-4xl rounded-[32px] bg-white/5 p-6 md:p-8">
            <h1 className="font-jakarta text-3xl font-black text-white">{subject.name}</h1>
            <p className="mt-2 text-sm text-gray-400">
              {subject.badge} · {domainLabel} · {subject.pages} pages
            </p>

            <div className="mt-8 space-y-8">
              {chapterDescriptions.map((chapter, index) => (
                <section key={chapter.name} className="border-b border-white/10 pb-8 last:border-b-0">
                  <h3 className="text-xl font-black text-white">
                    {index + 1}. {chapter.name}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-gray-300">{chapter.details}</p>
                </section>
              ))}
            </div>
          </div>
        </div>
      </div>

      {highlightPopup && (
        <div className="pointer-events-none fixed z-[130] -translate-x-1/2 -translate-y-full" style={{ left: highlightPopup.x, top: highlightPopup.y }}>
          <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-[rgb(var(--bg-card))] px-3 py-2 shadow-xl">
            <button type="button" onClick={() => window.alert(`Ask AI about: ${highlightPopup.text}`)} className="rounded-full bg-brand px-3 py-1 text-xs font-black text-white">
              Ask AI
            </button>
            <button
              type="button"
              onClick={() => {
                const utterance = new SpeechSynthesisUtterance(highlightPopup.text);
                window.speechSynthesis.cancel();
                window.speechSynthesis.speak(utterance);
              }}
              className="rounded-full bg-white/5 px-3 py-1 text-xs font-black text-gray-200"
            >
              Speak
            </button>
          </div>
        </div>
      )}

      {showSandbox && supportsSandbox(subject) && (
        <div className="absolute inset-x-0 bottom-0 z-[120] px-4 md:px-6">
          <CodeSandbox />
        </div>
      )}

      <div className="border-t border-white/10 bg-[rgb(var(--bg-card))]/90 p-4 backdrop-blur">
        {(hasReachedBottom || topicTimer === 0) && (
          <button type="button" onClick={onFinish} className="w-full rounded-2xl bg-brand px-6 py-4 text-sm font-black text-white">
            Take Quiz →
          </button>
        )}
      </div>
    </div>
  );
};
