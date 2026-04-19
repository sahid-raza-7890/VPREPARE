import { COURSE_CATALOG as LEGACY_COURSE_CATALOG } from './constants';

export interface Chapter {
  name: string;
  topics: string;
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
  chapters: Chapter[];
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

const makeSubject = (
  id: number,
  icon: string,
  name: string,
  color: string,
  badge: string,
  pages: number,
  pts: number,
  time: string,
  desc: string,
  chapterNames: string[],
): Subject => ({
  id,
  icon,
  name,
  color,
  badge,
  pages,
  pts,
  time,
  desc,
  chapters: chapterNames.map((chapterName, idx) => ({
    name: chapterName,
    topics: `Topic ${idx + 1}: core ideas, worked examples, recap prompts, and revision checkpoints for ${chapterName.toLowerCase()}.`,
  })),
});

const schoolTemplates = [
  ['📘', 'English', '#f59e0b', 'Language', 'Build reading fluency, grammar confidence, and expressive writing.'],
  ['🔢', 'Mathematics', '#3b82f6', 'Core', 'Practice concepts with stepwise reasoning and visual examples.'],
  ['🔬', 'Science', '#10b981', 'Science', 'Explore observation, experiments, and daily-life applications.'],
  ['🌍', 'Social Studies', '#ec4899', 'Social', 'Understand history, civics, geography, and society.'],
  ['💻', 'Computer Basics', '#8b5cf6', 'Tech', 'Learn digital skills, devices, safe browsing, and logic.'],
] as const;

export const SCHOOL_CATALOG: SchoolClass[] = [];
export const INTER_CATALOG: InterGroup[] = [];
export const COLLEGE_CATALOG: CollegeDegree[] = [];
export const COURSE_CATALOG: LegacyCourse[] = [];
