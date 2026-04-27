import React from 'react';
import { COLLEGE_CATALOG } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';

interface CollegeDegreeListProps {
  onGoCatalog: () => void;
  onGoCollege: () => void;
  onSelectDegree: (degreeId: string) => void;
}

export const CollegeDegreeList: React.FC<CollegeDegreeListProps> = ({
  onGoCatalog,
  onGoCollege,
  onSelectDegree,
}) => (
  <div className="space-y-6">
    <Breadcrumb crumbs={[{ label: 'Courses', onClick: onGoCatalog }, { label: 'College', onClick: onGoCollege }]} />

    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {COLLEGE_CATALOG.map((degree) => (
        <button
          key={degree.id}
          type="button"
          onClick={() => onSelectDegree(degree.id)}
          className="rounded-[24px] border border-white/10 bg-[rgb(var(--bg-card))] p-5 text-left transition-all hover:-translate-y-1"
        >
          <div className="text-4xl">{degree.icon}</div>
          <div className="mt-4 text-lg font-black text-white">{degree.label}</div>
          <div className="mt-1 text-sm text-gray-400">{degree.desc}</div>
          <div className="mt-4 inline-flex rounded-full px-3 py-1 text-xs font-black" style={{ backgroundColor: `${degree.color}15`, color: degree.color }}>
            {degree.branches.length} branches
          </div>
        </button>
      ))}
    </div>
  </div>
);
