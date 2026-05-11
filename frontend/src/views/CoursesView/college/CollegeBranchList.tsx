import React from 'react';
import { COLLEGE_CATALOG } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';
import { useDynamicCatalog } from '../../../hooks/useDynamicCatalog';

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
  const { college: allCollegeCourses } = useDynamicCatalog();

  // Count dynamic courses per branch using fuzzy matching
  const getDynamicCount = (branchId: string, branchName: string) => {
    return allCollegeCourses.filter(course => {
      const ds = course as any;
      if (!ds.isDynamic) return false;
      const courseBranch = (ds.branch || '').toLowerCase();
      const shortId = branchId.toLowerCase();
      const fullName = branchName.toLowerCase();
      // Match: exact full name, includes shortcode, or shortcode includes branch id
      return courseBranch === fullName || courseBranch.includes(shortId) || shortId === courseBranch;
    }).length;
  };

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
        {branches.map((branch) => {
          const staticCount = branch.subjects.length;
          const dynamicCount = getDynamicCount(branch.id, branch.name);
          const totalCount = staticCount + dynamicCount;
          return (
            <button
              key={branch.id}
              type="button"
              onClick={() => onSelectBranch(branch.id)}
              className="rounded-[24px] border border-white/10 bg-[rgb(var(--bg-card))] p-5 text-left transition-all hover:-translate-y-1"
            >
              <div className="text-2xl font-black text-white">{branch.id.toUpperCase()}</div>
              <div className="mt-2 text-sm text-gray-400">{branch.name}</div>
              <div className="mt-4 inline-flex rounded-full bg-white/5 px-3 py-1 text-xs font-bold text-gray-300">
                {totalCount} subject{totalCount !== 1 ? 's' : ''}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
