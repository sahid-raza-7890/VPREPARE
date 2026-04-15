import React from 'react';
import { SCHOOL_CATALOG } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';

interface SchoolClassListProps {
  onGoCatalog: () => void;
  onGoSchool: () => void;
  onSelectClass: (classNum: number) => void;
}

export const SchoolClassList: React.FC<SchoolClassListProps> = ({
  onGoCatalog,
  onGoSchool,
  onSelectClass,
}) => (
  <div className="space-y-6">
    <Breadcrumb crumbs={[{ label: 'Courses', onClick: onGoCatalog }, { label: 'School', onClick: onGoSchool }]} />

    <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
      {SCHOOL_CATALOG.map((schoolClass) => (
        <button
          key={schoolClass.classNum}
          type="button"
          onClick={() => onSelectClass(schoolClass.classNum)}
          className="rounded-[24px] border border-white/10 bg-[rgb(var(--bg-card))] p-5 text-left transition-all hover:-translate-y-1 hover:border-[#3b82f6]/40"
        >
          <div className="text-4xl font-black text-[#3b82f6]">{schoolClass.classNum}</div>
          <div className="mt-3 text-lg font-black text-white">Class {schoolClass.classNum}</div>
          <div className="mt-2 inline-flex rounded-full bg-[#3b82f6]/15 px-3 py-1 text-xs font-bold text-[#3b82f6]">
            {schoolClass.subjects.length} subjects
          </div>
        </button>
      ))}
    </div>
  </div>
);
