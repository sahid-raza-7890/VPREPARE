import React from 'react';
import type { Chapter } from '../../../lib/courseCatalog';

interface ChapterRowProps {
  chapter: Chapter;
  index: number;
  color: string;
  ptsPerChapter: number;
}

export const ChapterRow: React.FC<ChapterRowProps> = ({ chapter, index, color, ptsPerChapter }) => (
  <div className="flex items-start gap-4 border-b border-white/10 px-4 py-4 transition-colors hover:bg-white/5">
    <div className="rounded-lg px-3 py-2 text-xs font-black" style={{ backgroundColor: `${color}15`, color }}>
      Ch{index + 1}
    </div>
    <div className="min-w-0 flex-1">
      <div className="text-sm font-bold text-white">{chapter.name}</div>
      <p className="mt-1 text-xs leading-relaxed text-gray-500">{chapter.topics}</p>
    </div>
    <div className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: `${color}15`, color }}>
      +{ptsPerChapter} pts
    </div>
  </div>
);
