import { COURSE_CATALOG as LEGACY_COURSE_CATALOG } from './constants';

export interface Unit {
  name: string;
  topics: string;
  estimated_minutes?: number;
}

export interface Subject {
  id: number;
  icon: string;
  name: string;
  color: string;
  badge: string;
  pages: number;
  pts: number;
  time: string;
  desc: string;
  units: Unit[];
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
export const COLLEGE_CATALOG: CollegeDegree[] = [];
export const COURSE_CATALOG: LegacyCourse[] = [];
