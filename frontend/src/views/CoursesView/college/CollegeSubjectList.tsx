import React, { useMemo } from 'react';
import { COLLEGE_CATALOG, type Subject } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';
import { SubjectCard } from '../shared/SubjectCard';
import { useDynamicCatalog } from '../../../hooks/useDynamicCatalog';

interface CollegeSubjectListProps {
  selectedDegree: string | null;
  selectedBranch: string | null;
  onGoCatalog: () => void;
  onGoCollege: () => void;
  onSelectSubject: (subject: Subject) => void;
}

export const CollegeSubjectList: React.FC<CollegeSubjectListProps> = ({
  selectedDegree,
  selectedBranch,
  onGoCatalog,
  onGoCollege,
  onSelectSubject,
}) => {
  const { college: allCollegeSubjects } = useDynamicCatalog();
  const degree = COLLEGE_CATALOG.find((item) => item.id === selectedDegree);
  const branch = degree?.branches.find((item) => item.id === selectedBranch);
  
  const subjects = useMemo(() => {
    const staticOnes = branch?.subjects ?? [];
    const dynamicOnes = allCollegeSubjects.filter(s => (s as any).isDynamic);
    return [...staticOnes, ...dynamicOnes];
  }, [branch, allCollegeSubjects]);

  return (
    <div className="space-y-6">
      <Breadcrumb
        crumbs={[
          { label: 'Courses', onClick: onGoCatalog },
          { label: 'College', onClick: onGoCollege },
          { label: degree?.label ?? '-', onClick: () => undefined },
          { label: branch?.name ?? '-', onClick: () => undefined },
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
