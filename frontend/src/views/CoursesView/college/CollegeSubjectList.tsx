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
  onGoDegree: () => void;
  onSelectSubject: (subject: Subject) => void;
}

export const CollegeSubjectList: React.FC<CollegeSubjectListProps> = ({
  selectedDegree,
  selectedBranch,
  onGoCatalog,
  onGoCollege,
  onGoDegree,
  onSelectSubject,
}) => {
  const { college: allCollegeSubjects } = useDynamicCatalog();
  const degree = COLLEGE_CATALOG.find((item) => item.id === selectedDegree);
  const branch = degree?.branches.find((item) => item.id === selectedBranch);
  
  const subjects = useMemo(() => {
    const staticOnes = branch?.subjects ?? [];
    const dynamicOnes = allCollegeSubjects.filter(s => {
      const ds = s as any;
      if (!ds.isDynamic) return false;
      
      // Match Program (B.Tech, M.Tech, etc)
      const programMatch = ds.program?.toLowerCase() === degree?.label?.toLowerCase() || 
                          ds.program?.toLowerCase() === degree?.id?.toLowerCase();
      
      // Match Branch (CSE, ECE, etc)
      const dbBranch = ds.branch?.toLowerCase() || '';
      const bName = branch?.name?.toLowerCase() || '';
      const bId = branch?.id?.toLowerCase() || '';
      const branchMatch = dbBranch.includes(bName) || dbBranch.includes(bId) || (bName && bName.includes(dbBranch)) || (bId && bId.includes(dbBranch));
      
      return programMatch && branchMatch;
    });
    return [...staticOnes, ...dynamicOnes];
  }, [branch, allCollegeSubjects, degree]);

  return (
    <div className="space-y-6">
      <Breadcrumb
        crumbs={[
          { label: 'Courses', onClick: onGoCatalog },
          { label: 'College', onClick: onGoCollege },
          { label: degree?.label ?? '-', onClick: onGoDegree },
          { label: branch?.name ?? '-', onClick: () => undefined },
        ]}
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subjects.length > 0 ? (
          subjects.map((subject) => (
            <SubjectCard key={subject.id} subject={subject} onClick={() => onSelectSubject(subject)} />
          ))
        ) : (
          <div className="col-span-full py-20 text-center bg-white/5 rounded-[2.5rem] border border-white/10 shadow-inner">
            <div className="text-5xl mb-6">📭</div>
            <h3 className="text-2xl font-black text-white mb-3 tracking-tight">No Courses Found</h3>
            <p className="text-gray-400 max-w-md mx-auto text-sm leading-relaxed">
              The AI factory hasn't generated any modules for <span className="text-brand font-bold">{branch?.name || 'this branch'}</span> yet. Check back soon!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
