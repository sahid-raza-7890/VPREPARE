import React from 'react';
import { COLLEGE_CATALOG } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';
import { useDynamicCatalog } from '../../../hooks/useDynamicCatalog';
import { SubjectCard } from '../shared/SubjectCard';

interface CollegeDegreeListProps {
  onGoCatalog: () => void;
  onGoCollege: () => void;
  onSelectDegree: (degreeId: string) => void;
}

export const CollegeDegreeList: React.FC<CollegeDegreeListProps> = ({
  onGoCatalog,
  onGoCollege,
  onSelectDegree,
}) => {
  const { college: dynamicCollegeSubjects } = useDynamicCatalog();
  const hasStatic = COLLEGE_CATALOG.length > 0;

  return (
    <div className="space-y-6">
      <Breadcrumb crumbs={[{ label: 'Courses', onClick: onGoCatalog }, { label: 'College', onClick: onGoCollege }]} />

      {hasStatic ? (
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
      ) : (
        <div className="space-y-4">
           <div className="flex items-center gap-3 mb-6">
              <div className="w-1.5 h-6 bg-emerald-500 rounded-full" />
              <h2 className="text-xl font-black text-white">Live AI Courses</h2>
           </div>
           <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {dynamicCollegeSubjects.map((subject) => (
              <SubjectCard key={subject.id} subject={subject} onClick={() => onSelectDegree('dynamic')} /> 
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
