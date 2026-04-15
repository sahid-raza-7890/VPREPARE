import React from 'react';
import { COURSE_CATALOG } from '../../lib/courseCatalog';
import { Breadcrumb } from './shared/Breadcrumb';

interface CoursesCatalogProps {
  completedCount: number;
  onGoCatalog: () => void;
  onGoSchool: () => void;
  onGoIntermediate: () => void;
  onGoCollege: () => void;
}

const domainCards = [
  { title: 'School', subtitle: 'CBSE & State Board Syllabus · 10 Classes', accent: '#3b82f6', icon: '🏫' },
  { title: 'Intermediate', subtitle: 'MPC · BiPC · CEC · MEC · HEC · 2 Years', accent: '#8b5cf6', icon: '📚' },
  { title: 'College', subtitle: 'B.Tech · Degree · Pharmacy · Law · MBBS · MBA · MCA', accent: '#10b981', icon: '🎓' },
] as const;

export const CoursesCatalog: React.FC<CoursesCatalogProps> = ({
  completedCount,
  onGoCatalog,
  onGoSchool,
  onGoIntermediate,
  onGoCollege,
}) => {
  const handlers = [onGoSchool, onGoIntermediate, onGoCollege];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Breadcrumb crumbs={[{ label: 'Courses', onClick: onGoCatalog }]} />
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-black text-white">
          <span>{completedCount}</span>
          <span className="text-gray-400">/</span>
          <span>{COURSE_CATALOG.length} completed</span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {domainCards.map((card, index) => (
          <button
            key={card.title}
            type="button"
            onClick={handlers[index]}
            className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-[rgb(var(--bg-card))] p-7 text-left transition-all hover:-translate-y-1 hover:border-white/20"
          >
            <div
              className="absolute inset-0 opacity-80"
              style={{
                background: `radial-gradient(circle at top right, ${card.accent}33, transparent 45%), linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0))`,
              }}
            />
            <div className="relative flex min-h-[220px] flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-3xl" style={{ backgroundColor: `${card.accent}18`, color: card.accent }}>
                  {card.icon}
                </div>
                <span className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em]" style={{ backgroundColor: `${card.accent}15`, color: card.accent }}>
                  Explore
                </span>
              </div>
              <div>
                <h2 className="font-jakarta text-2xl font-black text-white">{card.title}</h2>
                <p className="mt-3 max-w-xs text-sm leading-relaxed text-gray-400">{card.subtitle}</p>
              </div>
              <div className="mt-6 text-xs font-black uppercase tracking-[0.24em] text-gray-500 transition-colors group-hover:text-white">Open Section →</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
