import React, { useMemo } from 'react';
import { SCHOOL_CATALOG, type Subject } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';
import { SubjectCard } from '../shared/SubjectCard';

interface SchoolSubjectListProps {
  selectedClass: number | null;
  onGoCatalog: () => void;
  onGoSchool: () => void;
  onSelectSubject: (subject: Subject) => void;
}

import { useDynamicCatalog } from '../../../hooks/useDynamicCatalog';

export const SchoolSubjectList: React.FC<SchoolSubjectListProps> = ({
  selectedClass,
  onGoCatalog,
  onGoSchool,
  onSelectSubject,
}) => {
  const { school: allSchoolSubjects } = useDynamicCatalog();
  
  const subjects = useMemo(() => {
    // 1. Get static subjects for this class
    const staticOnes = SCHOOL_CATALOG.find((item) => item.classNum === selectedClass)?.subjects ?? [];
    
    // 2. Get dynamic subjects that match this class or are general school domain
    const dynamicOnes = allSchoolSubjects.filter(s => 
      (s as any).isDynamic && ((s as any).classNum === selectedClass || !(s as any).classNum)
    );
    
    return [...staticOnes, ...dynamicOnes];
  }, [selectedClass, allSchoolSubjects]);

  return (
    <div className="space-y-6">
      <Breadcrumb
        crumbs={[
          { label: 'Courses', onClick: onGoCatalog },
          { label: 'School', onClick: onGoSchool },
          { label: `Class ${selectedClass ?? '-'}`, onClick: () => undefined },
        ]}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.map((subject) => (
          <SubjectCard key={subject.id} subject={subject} onClick={() => onSelectSubject(subject)} />
        ))}
      </div>
    </div>
  );
};
