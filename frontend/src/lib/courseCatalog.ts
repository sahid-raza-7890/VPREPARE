import { COURSE_CATALOG as LEGACY_COURSE_CATALOG } from './constants';

export interface Unit {
  id?: string | number;
  name: string;
  topics: string | any[];
  topicsList?: any[];
  estimated_minutes?: number;
  video_url?: string;
  content_markdown?: string;
  details?: string;
}

export interface Subject {
  id: number | string;
  icon: string;
  name: string;
  color: string;
  badge: string;
  pages: number;
  pts: number;
  time: string;
  desc: string;
  units: Unit[];
  tier?: 'school' | 'intermediate' | 'college';
}

export interface SchoolClass {
  classNum: number;
  label: string;
  subjects: Subject[];
}

export interface InterGroup {
  id: string;
  label: string;
  color: string;
  years: {
    1: Subject[];
    2: Subject[];
  };
}

export interface CollegeBranch {
  id: string;
  name: string;
  subjects: Subject[];
}

export interface CollegeDegree {
  id: string;
  label: string;
  icon: string;
  color: string;
  desc: string;
  branches: CollegeBranch[];
}

export type LegacyCourse = (typeof LEGACY_COURSE_CATALOG)[number];

export const SCHOOL_CATALOG: SchoolClass[] = [];

export const INTER_CATALOG: InterGroup[] = [];

export const COLLEGE_CATALOG: CollegeDegree[] = [
  {
    id: 'btech',
    label: 'B.Tech',
    icon: '⚙️',
    color: '#8b5cf6',
    desc: 'Bachelor of Technology',
    branches: [
      { id: 'cse', name: 'Computer Science and Engineering (CSE)', subjects: [] },
      { id: 'ece', name: 'Electronics and Communication Engineering (ECE)', subjects: [] },
      { id: 'eee', name: 'Electrical and Electronics Engineering (EEE)', subjects: [] },
      { id: 'me', name: 'Mechanical Engineering (ME)', subjects: [] },
      { id: 'ce', name: 'Civil Engineering (CE)', subjects: [] },
      { id: 'aiml', name: 'Artificial Intelligence & Machine Learning (AI&ML)', subjects: [] },
    ]
  },
  {
    id: 'mtech',
    label: 'M.Tech',
    icon: '🚀',
    color: '#6366f1',
    desc: 'Master of Technology',
    branches: [
      { id: 'embedded', name: 'Embedded Systems', subjects: [] },
      { id: 'vlsi', name: 'VLSI Design', subjects: [] },
      { id: 'cs', name: 'Computer Science', subjects: [] },
    ]
  },
  {
    id: 'degree',
    label: 'Degree',
    icon: '🎓',
    color: '#10b981',
    desc: 'B.Sc, B.Com, B.A General Degrees',
    branches: [
      { id: 'bsc-comp', name: 'B.Sc (Computers)', subjects: [] },
      { id: 'bsc-mpc', name: 'B.Sc (MPC)', subjects: [] },
      { id: 'bcom-comp', name: 'B.Com (Computers)', subjects: [] },
    ]
  },
  {
    id: 'pharmacy',
    label: 'Pharmacy',
    icon: '💊',
    color: '#ef4444',
    desc: 'B.Pharm and M.Pharm Professional Courses',
    branches: [
      { id: 'pharmaceutics', name: 'Pharmaceutics', subjects: [] },
      { id: 'pharmacology', name: 'Pharmacology', subjects: [] },
    ]
  },
  {
    id: 'law',
    label: 'Law',
    icon: '⚖️',
    color: '#f59e0b',
    desc: 'LLB and LLM Legal Studies',
    branches: [
      { id: 'ballb', name: 'BA LLB', subjects: [] },
    ]
  },
  {
    id: 'medical',
    label: 'MBBS / Medical',
    icon: '🏥',
    color: '#ec4899',
    desc: 'Medical and Health Sciences',
    branches: [
      { id: 'gen-med', name: 'General Medicine', subjects: [] },
    ]
  },
  {
    id: 'mba',
    label: 'MBA',
    icon: '💼',
    color: '#3b82f6',
    desc: 'Master of Business Administration',
    branches: [
      { id: 'finance', name: 'Finance', subjects: [] },
      { id: 'marketing', name: 'Marketing', subjects: [] },
      { id: 'hr', name: 'Human Resources (HR)', subjects: [] },
    ]
  },
  {
    id: 'mca',
    label: 'MCA',
    icon: '🖥️',
    color: '#06b6d4',
    desc: 'Master of Computer Applications',
    branches: [
      { id: 'se', name: 'Software Engineering', subjects: [] },
      { id: 'da', name: 'Data Analytics', subjects: [] },
    ]
  }
];


export const COURSE_CATALOG: LegacyCourse[] = [];

