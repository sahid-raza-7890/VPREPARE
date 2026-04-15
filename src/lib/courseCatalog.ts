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

export const SCHOOL_CATALOG: SchoolClass[] = Array.from({ length: 10 }, (_, idx) => {
  const classNum = idx + 1;
  return {
    classNum,
    label: `Class ${classNum}`,
    subjects: schoolTemplates.map(([icon, name, color, badge, desc], subjectIdx) =>
      makeSubject(
        1000 + classNum * 10 + subjectIdx,
        icon,
        name,
        color,
        badge,
        12 + classNum + subjectIdx,
        45 + classNum * 4 + subjectIdx * 5,
        `${20 + classNum + subjectIdx * 3}m`,
        `Class ${classNum} ${name} syllabus. ${desc}`,
        ['Foundations', 'Guided Practice', 'Assessment Prep'],
      ),
    ),
  };
});

export const INTER_CATALOG: InterGroup[] = [
  {
    id: 'MPC',
    label: 'Maths, Physics, Chemistry',
    color: '#3b82f6',
    years: {
      1: [
        makeSubject(2101, '∫', 'Mathematics IA', '#3b82f6', 'Core', 28, 110, '55m', 'Limits, algebra, and trigonometric foundations for first year MPC.', ['Algebra', 'Trigonometry', 'Coordinate Geometry']),
        makeSubject(2102, '🚀', 'Physics I', '#3b82f6', 'Science', 24, 105, '48m', 'Mechanics, vectors, and motion with problem-first explanations.', ['Motion', 'Forces', 'Work and Energy']),
        makeSubject(2103, '⚗️', 'Chemistry I', '#3b82f6', 'Science', 22, 100, '45m', 'Atomic models, bonding, and stoichiometry essentials.', ['Atomic Structure', 'Chemical Bonding', 'Mole Concept']),
      ],
      2: [
        makeSubject(2201, '∑', 'Mathematics IIA', '#3b82f6', 'Core', 30, 120, '1h 5m', 'Calculus, vectors, and probability for second year MPC.', ['Calculus', 'Vectors', 'Probability']),
        makeSubject(2202, '🧲', 'Physics II', '#3b82f6', 'Science', 26, 110, '52m', 'Electricity, magnetism, and modern physics.', ['Electrostatics', 'Current Electricity', 'Modern Physics']),
        makeSubject(2203, '🧪', 'Chemistry II', '#3b82f6', 'Science', 24, 105, '50m', 'Organic chemistry, kinetics, and applied reactions.', ['Organic Basics', 'Chemical Kinetics', 'Everyday Chemistry']),
      ],
    },
  },
  {
    id: 'BiPC',
    label: 'Biology, Physics, Chemistry',
    color: '#10b981',
    years: {
      1: [
        makeSubject(2301, '🧬', 'Botany I', '#10b981', 'Science', 24, 105, '46m', 'Plant physiology, classification, and life processes.', ['Cell Biology', 'Plant Tissues', 'Photosynthesis']),
        makeSubject(2302, '🫀', 'Zoology I', '#10b981', 'Science', 24, 105, '46m', 'Human systems and animal diversity with crisp summaries.', ['Animal Diversity', 'Human Physiology', 'Nutrition']),
        makeSubject(2303, '🚀', 'Physics I', '#10b981', 'Science', 22, 95, '42m', 'Foundational mechanics and applied numericals.', ['Motion', 'Laws of Motion', 'Heat']),
      ],
      2: [
        makeSubject(2401, '🌿', 'Botany II', '#10b981', 'Science', 25, 110, '50m', 'Genetics, ecology, and reproduction in plants.', ['Genetics', 'Reproduction', 'Ecology']),
        makeSubject(2402, '🦴', 'Zoology II', '#10b981', 'Science', 25, 110, '50m', 'Evolution, biotechnology, and applied biology.', ['Evolution', 'Biotechnology', 'Human Health']),
        makeSubject(2403, '⚗️', 'Chemistry II', '#10b981', 'Science', 23, 100, '44m', 'Organic chemistry and practical applications for BiPC learners.', ['Organic Chemistry', 'Biomolecules', 'Chemistry in Daily Life']),
      ],
    },
  },
  {
    id: 'CEC',
    label: 'Commerce, Economics, Civics',
    color: '#f59e0b',
    years: {
      1: [
        makeSubject(2501, '💼', 'Commerce I', '#f59e0b', 'Core', 20, 90, '36m', 'Business basics, accounting concepts, and organization types.', ['Business Foundations', 'Accounting Basics', 'Entrepreneurship']),
        makeSubject(2502, '📉', 'Economics I', '#f59e0b', 'Core', 20, 90, '36m', 'Microeconomics, demand, supply, and market thinking.', ['Demand', 'Supply', 'Market Structures']),
        makeSubject(2503, '🏛️', 'Civics I', '#f59e0b', 'Social', 18, 85, '34m', 'Constitutional values, governance, and citizen roles.', ['Constitution', 'Government', 'Citizenship']),
      ],
      2: [
        makeSubject(2601, '📊', 'Commerce II', '#f59e0b', 'Core', 22, 95, '40m', 'Advanced accounts, banking, and business law essentials.', ['Partnerships', 'Banking', 'Business Law']),
        makeSubject(2602, '💹', 'Economics II', '#f59e0b', 'Core', 22, 95, '40m', 'Macroeconomics, public finance, and national income.', ['National Income', 'Public Finance', 'Development']),
        makeSubject(2603, '🗳️', 'Civics II', '#f59e0b', 'Social', 20, 90, '36m', 'Political systems, rights, and international relations.', ['Democracy', 'Rights', 'International Relations']),
      ],
    },
  },
  {
    id: 'MEC',
    label: 'Maths, Economics, Commerce',
    color: '#a855f7',
    years: {
      1: [
        makeSubject(2701, '📐', 'Mathematics I', '#a855f7', 'Core', 24, 100, '42m', 'Sets, algebra, and trigonometry for MEC students.', ['Sets', 'Algebra', 'Trigonometry']),
        makeSubject(2702, '📈', 'Economics I', '#a855f7', 'Core', 20, 90, '36m', 'Economic concepts with graphs and market interpretation.', ['Demand', 'Elasticity', 'Production']),
        makeSubject(2703, '🧾', 'Commerce I', '#a855f7', 'Core', 20, 90, '36m', 'Accounting, trade, and business structures made simple.', ['Trade', 'Book Keeping', 'Organization']),
      ],
      2: [
        makeSubject(2801, '🧮', 'Mathematics II', '#a855f7', 'Core', 26, 105, '46m', 'Calculus and probability applied to analytical problem solving.', ['Calculus', 'Probability', 'Statistics']),
        makeSubject(2802, '🏦', 'Economics II', '#a855f7', 'Core', 22, 95, '40m', 'Macroeconomic indicators and policy fundamentals.', ['National Income', 'Money', 'Fiscal Policy']),
        makeSubject(2803, '💳', 'Commerce II', '#a855f7', 'Core', 22, 95, '40m', 'Corporate accounting and commercial law basics.', ['Corporate Accounts', 'Company Forms', 'Commercial Law']),
      ],
    },
  },
  {
    id: 'HEC',
    label: 'History, Economics, Civics',
    color: '#ec4899',
    years: {
      1: [
        makeSubject(2901, '📜', 'History I', '#ec4899', 'Social', 22, 95, '40m', 'Ancient to medieval history through themes and timelines.', ['Ancient India', 'Medieval India', 'World Beginnings']),
        makeSubject(2902, '📉', 'Economics I', '#ec4899', 'Core', 20, 90, '36m', 'Economic fundamentals and everyday decision-making.', ['Basics', 'Demand', 'Production']),
        makeSubject(2903, '🏛️', 'Civics I', '#ec4899', 'Social', 18, 85, '34m', 'Democracy, constitution, and institutions in context.', ['Values', 'Institutions', 'Citizenship']),
      ],
      2: [
        makeSubject(3001, '🗺️', 'History II', '#ec4899', 'Social', 24, 100, '44m', 'Modern history, reform movements, and political change.', ['Modern India', 'National Movement', 'World Wars']),
        makeSubject(3002, '💹', 'Economics II', '#ec4899', 'Core', 22, 95, '40m', 'Macroeconomic perspectives and development studies.', ['Growth', 'Public Finance', 'Globalization']),
        makeSubject(3003, '⚖️', 'Civics II', '#ec4899', 'Social', 20, 90, '36m', 'Rights, public policy, and comparative governance.', ['Rights', 'Policy', 'Global Governance']),
      ],
    },
  },
];

export const COLLEGE_CATALOG: CollegeDegree[] = [
  { id: 'btech', label: 'B.Tech', icon: '💻', color: '#3b82f6', desc: '4 years', branches: [{ id: 'cse', name: 'Computer Science Engineering', subjects: [makeSubject(3101, '☕', 'Java OOP', '#3b82f6', 'Programming', 26, 130, '52m', 'Classes, objects, inheritance, and real-world code patterns.', ['Classes and Objects', 'Inheritance', 'Polymorphism']), makeSubject(3102, '🧠', 'Data Structures', '#3b82f6', 'DSA', 28, 140, '58m', 'Arrays, linked lists, stacks, and runtime thinking.', ['Arrays', 'Linked Lists', 'Stacks and Queues']), makeSubject(3103, '🌐', 'Web Fundamentals', '#3b82f6', 'Web', 24, 120, '48m', 'HTML, CSS, and responsive UI basics for product building.', ['HTML', 'CSS', 'Responsive Layouts'])] }, { id: 'ece', name: 'Electronics and Communication Engineering', subjects: [makeSubject(3111, '📡', 'Signals and Systems', '#3b82f6', 'Core', 24, 120, '50m', 'Signals, transforms, and communication basics.', ['Signals', 'Systems', 'Applications']), makeSubject(3112, '🔌', 'Digital Electronics', '#3b82f6', 'Core', 22, 115, '46m', 'Logic gates, circuits, and combinational design.', ['Logic Gates', 'Boolean Algebra', 'Sequential Circuits'])] }, { id: 'mech', name: 'Mechanical Engineering', subjects: [makeSubject(3121, '⚙️', 'Engineering Mechanics', '#3b82f6', 'Core', 24, 120, '50m', 'Statics, dynamics, and applied machine analysis.', ['Statics', 'Dynamics', 'Applications']), makeSubject(3122, '🔥', 'Thermodynamics', '#3b82f6', 'Science', 22, 115, '46m', 'Heat, work, energy systems, and engineering cycles.', ['Heat and Work', 'Laws', 'Cycles'])] }] },
  { id: 'degree', label: 'B.A/B.Sc/B.Com', icon: '🎓', color: '#10b981', desc: '3 years', branches: [{ id: 'bsc-cs', name: 'B.Sc Computer Science', subjects: [makeSubject(3201, '🐍', 'Python Basics', '#10b981', 'Programming', 20, 100, '40m', 'Syntax, functions, data types, and practice snippets.', ['Syntax', 'Functions', 'Collections']), makeSubject(3202, '💾', 'DBMS Essentials', '#10b981', 'Core', 18, 95, '36m', 'Data modeling, SQL, and transactions.', ['ER Models', 'SQL', 'Normalization'])] }, { id: 'ba-history', name: 'B.A History', subjects: [makeSubject(3211, '🏺', 'Indian History', '#10b981', 'Social', 20, 100, '38m', 'Timelines, causes, and cultural shifts across eras.', ['Ancient', 'Medieval', 'Modern']), makeSubject(3212, '🌍', 'World History', '#10b981', 'Social', 19, 95, '36m', 'Major world events and cross-regional developments.', ['Revolutions', 'Empires', 'Contemporary World'])] }, { id: 'bcom', name: 'B.Com General', subjects: [makeSubject(3221, '📒', 'Financial Accounting', '#10b981', 'Core', 22, 105, '42m', 'Journal entries, ledgers, and reporting basics.', ['Journal', 'Ledger', 'Final Accounts']), makeSubject(3222, '🏢', 'Business Organization', '#10b981', 'Core', 18, 95, '35m', 'Business forms, management basics, and operations.', ['Forms of Business', 'Management', 'Operations'])] }] },
  { id: 'bpharmacy', label: 'B.Pharmacy', icon: '💊', color: '#f59e0b', desc: '4 years', branches: [{ id: 'pharmaceutics', name: 'Pharmaceutics', subjects: [makeSubject(3301, '🧫', 'Pharmaceutics I', '#f59e0b', 'Science', 24, 115, '48m', 'Dosage forms, formulations, and pharmaceutical processes.', ['Dosage Forms', 'Formulations', 'Stability']), makeSubject(3302, '🧪', 'Pharmaceutical Chemistry', '#f59e0b', 'Science', 22, 110, '44m', 'Drug chemistry, reactions, and medicinal relevance.', ['Organic Concepts', 'Drug Chemistry', 'Analysis'])] }] },
  { id: 'llb', label: 'LLB/BA LLB', icon: '⚖️', color: '#ef4444', desc: '3 to 5 years', branches: [{ id: 'law', name: 'Law', subjects: [makeSubject(3401, '📘', 'Constitutional Law', '#ef4444', 'Core', 22, 110, '42m', 'Fundamental rights, directive principles, and case context.', ['Preamble', 'Rights', 'Judicial Review']), makeSubject(3402, '🏛️', 'Legal Methods', '#ef4444', 'Core', 20, 105, '40m', 'Legal reasoning, precedent, and interpretation methods.', ['Sources of Law', 'Precedent', 'Interpretation'])] }] },
  { id: 'mbbs', label: 'MBBS', icon: '🩺', color: '#22c55e', desc: '5.5 years', branches: [{ id: 'medicine', name: 'Medicine', subjects: [makeSubject(3501, '🫀', 'Human Anatomy', '#22c55e', 'Science', 26, 125, '54m', 'Body systems, terminology, and structural understanding.', ['Upper Limb', 'Thorax', 'Neuro Anatomy']), makeSubject(3502, '🧬', 'Biochemistry', '#22c55e', 'Science', 24, 120, '48m', 'Metabolism, enzymes, and molecular medicine basics.', ['Biomolecules', 'Enzymes', 'Metabolism'])] }] },
  { id: 'mba', label: 'MBA', icon: '📈', color: '#a855f7', desc: '2 years', branches: [{ id: 'finance', name: 'Finance', subjects: [makeSubject(3601, '💹', 'Managerial Finance', '#a855f7', 'Core', 20, 110, '40m', 'Capital budgeting, risk, and financial decisions.', ['Time Value', 'Risk', 'Capital Budgeting']), makeSubject(3602, '📊', 'Business Analytics', '#a855f7', 'Core', 20, 110, '40m', 'Dashboards, KPIs, and data-driven decision making.', ['KPIs', 'Visualization', 'Forecasting'])] }, { id: 'marketing', name: 'Marketing', subjects: [makeSubject(3611, '📣', 'Marketing Management', '#a855f7', 'Core', 20, 105, '38m', 'Segmentation, branding, and campaign strategy.', ['Segmentation', 'Branding', 'Campaigns']), makeSubject(3612, '🤝', 'Consumer Behaviour', '#a855f7', 'Core', 18, 100, '35m', 'Audience insight, buying behavior, and positioning.', ['Motivation', 'Decision Journey', 'Positioning'])] }] },
  { id: 'mca', label: 'MCA', icon: '🖥️', color: '#6366f1', desc: '2 years', branches: [{ id: 'software', name: 'Software Engineering', subjects: [makeSubject(3701, '🧩', 'Software Engineering', '#6366f1', 'Core', 22, 115, '44m', 'Requirements, design, testing, and release thinking.', ['Requirements', 'Design', 'Testing']), makeSubject(3702, '🗄️', 'Advanced DBMS', '#6366f1', 'Core', 20, 110, '40m', 'Transactions, indexing, and scalable database patterns.', ['Transactions', 'Indexes', 'Concurrency'])] }] },
  { id: 'bca', label: 'BCA', icon: '💾', color: '#f97316', desc: '3 years', branches: [{ id: 'application-dev', name: 'Application Development', subjects: [makeSubject(3801, '🌐', 'Frontend Foundations', '#f97316', 'Web', 20, 105, '38m', 'HTML, CSS, JS, and UI thinking for product screens.', ['HTML', 'CSS', 'JavaScript']), makeSubject(3802, '🛠️', 'C Programming', '#f97316', 'Programming', 22, 110, '42m', 'Variables, control flow, functions, and arrays.', ['Basics', 'Control Flow', 'Functions'])] }] },
  { id: 'nursing', label: 'B.Sc Nursing', icon: '🏥', color: '#ec4899', desc: '4 years', branches: [{ id: 'clinical', name: 'Clinical Nursing', subjects: [makeSubject(3901, '🩹', 'Nursing Foundations', '#ec4899', 'Science', 22, 110, '42m', 'Patient care, ethics, hygiene, and ward practices.', ['Care Basics', 'Patient Safety', 'Documentation']), makeSubject(3902, '👶', 'Community Health Nursing', '#ec4899', 'Science', 20, 105, '38m', 'Public health, outreach, and preventive care.', ['Public Health', 'Family Care', 'Prevention'])] }] },
];

export const COURSE_CATALOG = LEGACY_COURSE_CATALOG;
