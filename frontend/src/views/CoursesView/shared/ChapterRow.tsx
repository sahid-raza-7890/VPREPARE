import React from 'react';
import type { Unit } from '../../../lib/courseCatalog';

interface UnitRowProps {
  unit: Unit;
  index: number;
  color: string;
  ptsPerUnit: number;
  unitPrefix?: string;
}

export const ChapterRow: React.FC<UnitRowProps> = ({ unit, index, color, ptsPerUnit, unitPrefix = 'U' }) => (
  <div className="group flex items-start gap-5 border-b border-white/[0.05] px-6 py-5 transition-all hover:bg-white/[0.03]">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[10px] font-black tracking-tighter" style={{ backgroundColor: `${color}15`, color }}>
      {unitPrefix}{index + 1}
    </div>
    <div className="min-w-0 flex-1 pt-1">
      <div className="font-jakarta text-sm font-black text-white group-hover:text-brand transition-colors">{unit.name}</div>
      <p className="mt-1 text-[11px] leading-relaxed text-gray-500 line-clamp-2">{(unit as any).module_summary || unit.topics}</p>
    </div>
    <div className="flex flex-col items-end gap-1">
      <div className="whitespace-nowrap rounded-full px-3 py-1 text-[9px] font-black uppercase tracking-widest shadow-sm" style={{ backgroundColor: `${color}10`, color }}>
        +{ptsPerUnit} PTS
      </div>
    </div>
  </div>
);
