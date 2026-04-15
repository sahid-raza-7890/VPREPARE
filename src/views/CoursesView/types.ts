import type { Subject } from '../../lib/courseCatalog';

export type CourseView =
  | 'catalog'
  | 'school-classes'
  | 'school-subjects'
  | 'inter-groups'
  | 'inter-subjects'
  | 'college-degrees'
  | 'college-branches'
  | 'college-subjects'
  | 'syllabus'
  | 'pre-ad'
  | 'reading'
  | 'quiz'
  | 'post-ad';

export interface CourseNavState {
  view: CourseView;
  selectedClass: number | null;
  selectedGroup: string | null;
  selectedYear: 1 | 2;
  selectedDegree: string | null;
  selectedBranch: string | null;
  selectedSubject: Subject | null;
}

export interface CourseActions {
  setView: (v: CourseView) => void;
  setSelectedClass: (n: number) => void;
  setSelectedGroup: (g: string) => void;
  setSelectedYear: (y: 1 | 2) => void;
  setSelectedDegree: (d: string) => void;
  setSelectedBranch: (b: string) => void;
  setSelectedSubject: (s: Subject) => void;
  resetStudy: () => void;
}
