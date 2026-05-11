import React, { useMemo, useState } from 'react';
import type { Subject } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';
import { ChapterRow } from '../shared/ChapterRow';
import { TierDictionary, Tier } from '../../../config/terminology';

interface SyllabusDrilldownProps {
  crumbs: { label: string; onClick: () => void }[];
  subject: Subject | null;
  enrolled: boolean;
  completed: boolean;
  onStart: () => void;
}

export const SyllabusDrilldown: React.FC<SyllabusDrilldownProps> = ({
  crumbs,
  subject,
  enrolled,
  completed,
  onStart,
}) => {
  const [isEnrollOpen, setIsEnrollOpen] = useState(false);
  const ptsPerUnit = useMemo(() => {
    if (!subject || !subject.units) return 0;
    return Math.max(1, Math.round(subject.pts / (subject.units.length || 1)));
  }, [subject]);

  const terms = useMemo(() => {
    const tier: Tier = subject?.tier || 'intermediate';
    return TierDictionary[tier];
  }, [subject?.tier]);

  if (!subject) return null;

  return (
    <div className="space-y-6">
      <Breadcrumb crumbs={crumbs} />

      <div className="overflow-hidden rounded-[2.5rem] border border-white/[0.08] bg-white/[0.02] backdrop-blur-xl shadow-2xl">
        <div className="relative border-b border-white/[0.08] bg-gradient-to-br from-white/[0.05] to-transparent p-8 sm:p-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-center">
            <div 
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[2rem] text-4xl shadow-inner transition-transform hover:scale-105" 
              style={{ backgroundColor: `${subject.color}20`, color: subject.color, boxShadow: `0 0 40px ${subject.color}15` }}
            >
              {subject.icon}
            </div>
            <div className="space-y-1">
              <h1 className="font-jakarta text-3xl font-black tracking-tight text-white md:text-4xl">{subject.name}</h1>
              <p className="max-w-xl text-sm font-medium leading-relaxed text-gray-400/80">{subject.desc}</p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 text-[11px] font-black uppercase tracking-widest text-white">
               <span className="opacity-50">{terms.unit}s</span> {subject.pages}
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 text-[11px] font-black uppercase tracking-widest text-white">
               <span className="opacity-50">{terms.content}s</span> {subject.units?.length || 0}
            </div>
            <div className="flex items-center gap-2 rounded-2xl px-5 py-2.5 text-[11px] font-black uppercase tracking-widest" style={{ backgroundColor: `${subject.color}15`, color: subject.color }}>
               🏆 +{subject.pts} XP
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-5 py-2.5 text-[11px] font-black uppercase tracking-widest text-white">
               🎯 PASS 70%
            </div>
          </div>
        </div>

        <div>
          {subject.units?.map((unit, index) => (
            <ChapterRow 
              key={`${unit.name}-${index}`} 
              unit={unit} 
              index={index} 
              color={subject.color} 
              ptsPerUnit={ptsPerUnit} 
              unitPrefix={terms.unit[0]}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        {completed ? (
          <button type="button" onClick={onStart} className="rounded-2xl bg-[#22c55e] px-6 py-3 text-sm font-black text-black transition-opacity hover:opacity-90">
            {terms.statusDone}
          </button>
        ) : enrolled ? (
          <button type="button" onClick={onStart} className="rounded-2xl bg-brand px-6 py-3 text-sm font-black text-white transition-opacity hover:opacity-90">
            Resume {terms.course} →
          </button>
        ) : (
          <button type="button" onClick={() => setIsEnrollOpen(true)} className="rounded-2xl bg-white px-6 py-3 text-sm font-black text-black transition-opacity hover:opacity-90">
            Enroll & {terms.buttonStart}
          </button>
        )}
      </div>

      {isEnrollOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="relative w-full max-w-md overflow-hidden rounded-[3rem] border border-white/10 bg-[rgb(var(--bg-card))] p-10 text-center shadow-[0_0_80px_rgba(0,0,0,0.5)]">
            <div className="absolute inset-0 opacity-20" style={{ background: `radial-gradient(circle at top, ${subject.color}40, transparent 70%)` }} />
            
            <div className="relative z-10">
              <div 
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-[2rem] text-4xl shadow-inner mb-6" 
                style={{ backgroundColor: `${subject.color}20`, color: subject.color, boxShadow: `0 0 40px ${subject.color}15` }}
              >
                {subject.icon}
              </div>
              <h3 className="font-jakarta text-2xl font-black tracking-tight text-white">{subject.name}</h3>
              <p className="mt-3 text-sm font-medium leading-relaxed text-gray-400">{subject.desc}</p>
              
              <div className="mt-8 rounded-3xl border border-white/5 bg-white/[0.03] p-6 text-left space-y-4">
                 <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-gray-500">
                    <span>{terms.course} Depth</span>
                    <span className="text-white">{subject.pages} {terms.unit}s</span>
                 </div>
                 <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-gray-500">
                    <span>Estimated Time</span>
                    <span className="text-white">{subject.time}</span>
                 </div>
                 <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-widest text-gray-500">
                    <span>Reward Potential</span>
                    <span className="text-amber-400">+{subject.pts} V-COINS</span>
                 </div>
              </div>

              <div className="mt-10 flex gap-4">
                <button 
                  type="button" 
                  onClick={() => setIsEnrollOpen(false)} 
                  className="flex-1 rounded-[1.5rem] border border-white/10 bg-white/5 py-4 text-xs font-black uppercase tracking-widest text-gray-400 hover:bg-white/10 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsEnrollOpen(false);
                    onStart();
                  }}
                  className="flex-1 rounded-[1.5rem] bg-brand py-4 text-xs font-black uppercase tracking-widest text-white shadow-lg shadow-brand/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  {terms.buttonStart}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
