import React, { useMemo, useState } from 'react';
import type { Subject } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';
import { ChapterRow } from '../shared/ChapterRow';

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

  if (!subject) return null;

  return (
    <div className="space-y-6">
      <Breadcrumb crumbs={crumbs} />

      <div className="overflow-hidden rounded-[28px] border border-white/10 bg-[rgb(var(--bg-card))]">
        <div className="border-b border-white/10 bg-black/20 p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-3xl" style={{ backgroundColor: `${subject.color}15`, color: subject.color }}>
              {subject.icon}
            </div>
            <div>
              <h1 className="font-jakarta text-2xl font-black text-white">{subject.name}</h1>
              <p className="mt-1 text-sm text-gray-400">{subject.desc}</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold text-white">📄 {subject.pages} Units</div>
            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold text-white">📋 {subject.units?.length || 0} Content Blocks</div>
            <div className="rounded-full px-4 py-2 text-sm font-black" style={{ backgroundColor: `${subject.color}15`, color: subject.color }}>
              +{subject.pts} pts on completion
            </div>
            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold text-white">🎯 Min 7/10 to pass</div>
          </div>
        </div>

        <div>
          {subject.units?.map((unit, index) => (
            <ChapterRow key={`${unit.name}-${index}`} unit={unit} index={index} color={subject.color} ptsPerUnit={ptsPerUnit} />
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        {completed ? (
          <button type="button" onClick={onStart} className="rounded-2xl bg-[#22c55e] px-6 py-3 text-sm font-black text-black transition-opacity hover:opacity-90">
            Review Again
          </button>
        ) : enrolled ? (
          <button type="button" onClick={onStart} className="rounded-2xl bg-brand px-6 py-3 text-sm font-black text-white transition-opacity hover:opacity-90">
            Resume Study →
          </button>
        ) : (
          <button type="button" onClick={() => setIsEnrollOpen(true)} className="rounded-2xl bg-white px-6 py-3 text-sm font-black text-black transition-opacity hover:opacity-90">
            Enroll & Start →
          </button>
        )}
      </div>

      {isEnrollOpen && (
        <div className="absolute inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[28px] border border-white/10 bg-[rgb(var(--bg-card))] p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-3xl" style={{ backgroundColor: `${subject.color}15`, color: subject.color }}>
              {subject.icon}
            </div>
            <h3 className="mt-4 font-jakarta text-xl font-black text-white">{subject.name}</h3>
            <p className="mt-2 text-sm text-gray-400">{subject.desc}</p>
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-left text-sm text-gray-300">
              {subject.pages} pages · {subject.time} · 10 questions · minimum 7/10 to pass
            </div>
            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => setIsEnrollOpen(false)} className="flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-bold text-gray-300">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEnrollOpen(false);
                  onStart();
                }}
                className="flex-1 rounded-2xl bg-brand px-4 py-3 text-sm font-black text-white"
              >
                Enroll & Start
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
