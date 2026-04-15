import React from 'react';
import { SCHOOL_CATALOG, type Subject } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';
import { SubjectCard } from '../shared/SubjectCard';

interface SchoolSubjectListProps {
  selectedClass: number | null;
  onGoCatalog: () => void;
  onGoSchool: () => void;
  onSelectSubject: (subject: Subject) => void;
}

export const SchoolSubjectList: React.FC<SchoolSubjectListProps> = ({
  selectedClass,
  onGoCatalog,
  onGoSchool,
  onSelectSubject,
}) => {
  const subjects = SCHOOL_CATALOG.find((item) => item.classNum === selectedClass)?.subjects ?? [];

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
