export type Tier = 'school' | 'intermediate' | 'college';

export interface TierTerminology {
  theme: string;
  course: string;
  unit: string;
  content: string;
  quiz: string;
  buttonStart: string;
  statusDone: string;
}

export const TierDictionary: Record<Tier, TierTerminology> = {
  school: {
    theme: "RPG / Gamified",
    course: "Quest",
    unit: "Level",
    content: "Discovery",
    quiz: "Boss Challenge",
    buttonStart: "Begin Adventure!",
    statusDone: "Mastered 🌟",
  },
  intermediate: {
    theme: "Academic Prep",
    course: "Learning Path",
    unit: "Phase",
    content: "Core Concept",
    quiz: "Knowledge Check",
    buttonStart: "Start Phase",
    statusDone: "Completed ✓",
  },
  college: {
    theme: "Tactical / Engineering",
    course: "Blueprint",
    unit: "Node",
    content: "Intel / Briefing",
    quiz: "Validation",
    buttonStart: "Initialize Node",
    statusDone: "Verified ⚡",
  },
};
