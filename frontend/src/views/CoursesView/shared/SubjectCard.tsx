import React from 'react';
import type { Subject } from '../../../lib/courseCatalog';

interface SubjectCardProps {
  subject: Subject;
  onClick: () => void;
}

export const SubjectCard: React.FC<SubjectCardProps> = ({ subject, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="group relative w-full rounded-2xl border border-white/7 bg-[rgb(var(--bg-card))] p-5 text-left transition-all hover:-translate-y-0.5"
  >
    <div className="absolute inset-0 rounded-2xl opacity-0 transition-opacity group-hover:opacity-100" style={{ boxShadow: `inset 0 0 0 1px ${subject.color}20` }} />
    <div className="relative space-y-3">
      <div className="text-3xl">{subject.icon}</div>
      <span className="inline-flex rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em]" style={{ backgroundColor: `${subject.color}15`, color: subject.color }}>
        {subject.badge}
      </span>
      <div className="text-sm font-bold text-white">{subject.name}</div>
      <div className="text-xs font-semibold text-gray-400">📄 {subject.pages} pages · +{subject.pts} pts · ⏱ {subject.time}</div>
      <p className="pr-8 text-xs leading-relaxed text-gray-500">{subject.desc}</p>
      <span className="absolute bottom-0 right-0 text-lg text-gray-500 opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100">→</span>
    </div>
  </button>
);
