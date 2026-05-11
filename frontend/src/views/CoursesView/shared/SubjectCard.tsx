import React, { useMemo } from 'react';
import type { Subject } from '../../../lib/courseCatalog';
import { TierDictionary, Tier } from '../../../config/terminology';

interface SubjectCardProps {
  subject: Subject;
  onClick: () => void;
}

export const SubjectCard: React.FC<SubjectCardProps> = ({ subject, onClick }) => {
  const terms = useMemo(() => {
    const tier: Tier = subject?.tier || 'intermediate';
    return TierDictionary[tier];
  }, [subject?.tier]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6 text-left transition-all hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.04]"
    >
      <div className="absolute inset-0 opacity-0 transition-opacity group-hover:opacity-100" 
           style={{ background: `radial-gradient(circle at top right, ${subject.color}15, transparent 50%)` }} />
      
      <div className="relative space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-3xl transition-transform group-hover:scale-110">{subject.icon}</div>
        </div>
        
        <div>
          <div className="font-jakarta text-base font-black text-white">{subject.name}</div>
          <div className="mt-1 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-gray-500">
             <span className="uppercase">{subject.pages} {terms.unit}s</span>
             <span className="h-1 w-1 rounded-full bg-white/20" />
             <span className="text-brand">+{subject.pts} XP</span>
          </div>
        </div>

        <p className="line-clamp-2 text-[11px] leading-relaxed text-gray-500/80">{subject.desc}</p>
        
        <div className="flex items-center justify-between pt-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-600">{subject.time} read</span>
          <span className="text-lg text-brand opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100">→</span>
        </div>
      </div>
    </button>
  );
};
