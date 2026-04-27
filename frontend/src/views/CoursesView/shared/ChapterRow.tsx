import React from 'react';
import type { Unit } from '../../../lib/courseCatalog';

interface UnitRowProps {
  unit: Unit;
  index: number;
  color: string;
  ptsPerUnit: number;
}

export const ChapterRow: React.FC<UnitRowProps> = ({ unit, index, color, ptsPerUnit }) => (
  <div className="flex items-start gap-4 border-b border-white/10 px-4 py-4 transition-colors hover:bg-white/5">
    <div className="rounded-lg px-3 py-2 text-xs font-black" style={{ backgroundColor: `${color}15`, color }}>
      U{index + 1}
    </div>
    <div className="min-w-0 flex-1">
      <div className="text-sm font-bold text-white">{unit.name}</div>
      <p className="mt-1 text-xs leading-relaxed text-gray-500">{unit.topics}</p>
    </div>
    <div className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: `${color}15`, color }}>
      +{ptsPerUnit} pts
    </div>
  </div>
);
