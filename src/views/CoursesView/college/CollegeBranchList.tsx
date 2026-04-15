import React from 'react';
import { COLLEGE_CATALOG } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';

interface CollegeBranchListProps {
  selectedDegree: string | null;
  onGoCatalog: () => void;
  onGoCollege: () => void;
  onSelectBranch: (branchId: string) => void;
}

export const CollegeBranchList: React.FC<CollegeBranchListProps> = ({
  selectedDegree,
  onGoCatalog,
  onGoCollege,
  onSelectBranch,
}) => {
  const degree = COLLEGE_CATALOG.find((item) => item.id === selectedDegree);
  const branches = degree?.branches ?? [];

  return (
    <div className="space-y-6">
      <Breadcrumb
        crumbs={[
          { label: 'Courses', onClick: onGoCatalog },
          { label: 'College', onClick: onGoCollege },
          { label: degree?.label ?? '-', onClick: () => undefined },
        ]}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {branches.map((branch) => (
          <button
            key={branch.id}
            type="button"
            onClick={() => onSelectBranch(branch.id)}
            className="rounded-[24px] border border-white/10 bg-[rgb(var(--bg-card))] p-5 text-left transition-all hover:-translate-y-1"
          >
            <div className="text-2xl font-black text-white">{branch.id.toUpperCase()}</div>
            <div className="mt-2 text-sm text-gray-400">{branch.name}</div>
            <div className="mt-4 inline-flex rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-gray-300">
              {branch.subjects.length} subjects
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
