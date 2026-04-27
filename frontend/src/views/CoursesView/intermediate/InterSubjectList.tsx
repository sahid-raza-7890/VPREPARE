import { useDynamicCatalog } from '../../../hooks/useDynamicCatalog';
import React, { useMemo } from 'react';
import { INTER_CATALOG, type Subject } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';
import { SubjectCard } from '../shared/SubjectCard';

interface InterSubjectListProps {
  selectedGroup: string | null;
  selectedYear: 1 | 2;
  onGoCatalog: () => void;
  onGoIntermediate: () => void;
  onSetYear: (year: 1 | 2) => void;
  onSelectSubject: (subject: Subject) => void;
}

export const InterSubjectList: React.FC<InterSubjectListProps> = ({
  selectedGroup,
  selectedYear,
  onGoCatalog,
  onGoIntermediate,
  onSetYear,
  onSelectSubject,
}) => {
  const { intermediate: allInterSubjects } = useDynamicCatalog();
  const group = INTER_CATALOG.find((item) => item.id === selectedGroup);
  
  const subjects = useMemo(() => {
    const staticOnes = group?.years[selectedYear] ?? [];
    const dynamicOnes = allInterSubjects.filter(s => (s as any).isDynamic);
    return [...staticOnes, ...dynamicOnes];
  }, [group, selectedYear, allInterSubjects]);

  return (
    <div className="space-y-6">
      <Breadcrumb
        crumbs={[
          { label: 'Courses', onClick: onGoCatalog },
          { label: 'Intermediate', onClick: onGoIntermediate },
          { label: selectedGroup ?? '-', onClick: () => undefined },
        ]}
      />

      <div className="flex flex-wrap gap-3">
        {[1, 2].map((year) => {
          const active = selectedYear === year;
          return (
            <button
              key={year}
              type="button"
              onClick={() => onSetYear(year as 1 | 2)}
              className={`rounded-full px-5 py-3 text-sm font-black transition-all ${
                active ? 'text-white' : 'border border-white/10 bg-white/5 text-gray-400'
              }`}
              style={active ? { backgroundColor: group?.color ?? '#8b5cf6' } : undefined}
            >
              Inter {year === 1 ? '1st' : '2nd'} Year
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((subject) => (
          <SubjectCard key={subject.id} subject={subject} onClick={() => onSelectSubject(subject)} />
        ))}
      </div>
    </div>
  );
};
