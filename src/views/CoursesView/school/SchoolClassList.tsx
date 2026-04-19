import React, { useState, useMemo } from 'react';
import { SCHOOL_CATALOG, type Subject } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';

interface SchoolOnboardingProps {
  onGoCatalog: () => void;
  onGoSchool: () => void;
  onSelectClass: (classNum: number) => void;
  onSelectSubject: (subject: Subject) => void;
}

type SchoolStep = 'level' | 'class' | 'subjects';

interface LevelInfo {
  id: string;
  name: string;
  icon: string;
  classes: number[];
  color: string;
  description: string;
}

const SCHOOL_LEVELS: LevelInfo[] = [
  {
    id: 'primary',
    name: 'Primary',
    icon: '🌱',
    classes: [1, 2, 3, 4, 5],
    color: '#22c55e',
    description: 'Build strong foundations in reading, numbers, and general awareness',
  },
  {
    id: 'middle',
    name: 'Middle School',
    icon: '📖',
    classes: [6, 7, 8],
    color: '#3b82f6',
    description: 'Explore subjects deeply with structured practice and reasoning',
  },
  {
    id: 'secondary',
    name: 'Secondary',
    icon: '🎯',
    classes: [9, 10],
    color: '#a855f7',
    description: 'Board exam preparation with focused revision and mock tests',
  },
];

export const SchoolClassList: React.FC<SchoolOnboardingProps> = ({
  onGoCatalog,
  onGoSchool,
  onSelectClass,
  onSelectSubject,
}) => {
  const [step, setStep] = useState<SchoolStep>('level');
  const [selectedLevel, setSelectedLevel] = useState<LevelInfo | null>(null);
  const [selectedClass, setSelectedClass] = useState<number | null>(null);

  const classData = useMemo(() => {
    if (!selectedClass) return null;
    return SCHOOL_CATALOG.find(c => c.classNum === selectedClass) ?? null;
  }, [selectedClass]);

  const handleLevelSelect = (level: LevelInfo) => {
    setSelectedLevel(level);
    // If the level only has 2 classes (secondary), show class picker
    // For all levels, go to class selection
    setStep('class');
  };

  const handleClassSelect = (classNum: number) => {
    setSelectedClass(classNum);
    onSelectClass(classNum);
    setStep('subjects');
  };

  const handleBack = () => {
    if (step === 'subjects') {
      setStep('class');
      setSelectedClass(null);
    } else if (step === 'class') {
      setStep('level');
      setSelectedLevel(null);
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-[slide-up-fade_0.4s_ease-out]">
      <Breadcrumb crumbs={[
        { label: 'Courses', onClick: onGoCatalog },
        { label: 'School', onClick: onGoSchool },
        ...(selectedLevel ? [{ label: selectedLevel.name, onClick: () => { setStep('class'); setSelectedClass(null); } }] : []),
        ...(selectedClass ? [{ label: `Class ${selectedClass}`, onClick: () => undefined }] : []),
      ]} />

      {/* STEP 1: Level Selection */}
      {step === 'level' && (
        <div className="animate-[slide-up-fade_0.3s_ease-out] space-y-6 sm:space-y-8">
          <div className="text-center">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">Choose Your Level</h2>
            <p className="text-gray-500 text-sm mt-2">Select where you are in your school journey.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 max-w-4xl mx-auto">
            {SCHOOL_LEVELS.map((level) => (
              <button
                key={level.id}
                onClick={() => handleLevelSelect(level)}
                className="group relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.03] p-6 sm:p-8 text-left transition-all duration-300 hover:-translate-y-2 min-h-[44px]"
              >
                <div
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: `radial-gradient(circle at top right, ${level.color}20, transparent 60%)` }}
                />
                <div className="relative z-10">
                  <div className="text-4xl sm:text-5xl mb-4">{level.icon}</div>
                  <h3 className="text-xl sm:text-2xl font-black text-white mb-2">{level.name}</h3>
                  <p className="text-xs sm:text-sm text-gray-400 mb-4 leading-relaxed">{level.description}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {level.classes.map((c) => (
                      <span
                        key={c}
                        className="text-[10px] font-bold py-1 px-2.5 rounded-lg bg-white/5 border border-white/10 text-gray-400"
                      >
                        Class {c}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* STEP 2: Class Selection */}
      {step === 'class' && selectedLevel && (
        <div className="animate-[slide-up-fade_0.3s_ease-out] space-y-6 sm:space-y-8">
          <div className="text-center">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
              {selectedLevel.name} — Select Your Class
            </h2>
            <p className="text-gray-500 text-sm mt-2">Pick the class you're currently studying in.</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 max-w-3xl mx-auto">
            {selectedLevel.classes.map((classNum) => {
              const cd = SCHOOL_CATALOG.find(c => c.classNum === classNum);
              return (
                <button
                  key={classNum}
                  onClick={() => handleClassSelect(classNum)}
                  className="group rounded-[1.5rem] border border-white/10 bg-white/[0.03] p-5 sm:p-6 text-center transition-all duration-300 hover:-translate-y-1 min-h-[44px]"
                  style={{ ['--level-color' as string]: selectedLevel.color }}
                >
                  <div
                    className="text-3xl sm:text-4xl font-black mb-2 transition-colors"
                    style={{ color: selectedLevel.color }}
                  >
                    {classNum}
                  </div>
                  <p className="text-sm font-black text-white">Class {classNum}</p>
                  {cd && (
                    <p className="text-[10px] text-gray-500 mt-2 font-bold">{cd.subjects.length} subjects</p>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex justify-center pt-2">
            <button
              onClick={handleBack}
              className="flex items-center gap-2 text-gray-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest min-h-[44px] px-4"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back to Levels
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Subject Cards */}
      {step === 'subjects' && classData && (
        <div className="animate-[slide-up-fade_0.3s_ease-out] space-y-6 sm:space-y-8">
          <div className="text-center">
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
              Class {classData.classNum} — Subjects
            </h2>
            <p className="text-gray-500 text-sm mt-2">Choose a subject to start learning.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {classData.subjects.map((subject) => (
              <button
                key={subject.id}
                onClick={() => onSelectSubject(subject)}
                className="group rounded-[1.75rem] border border-white/10 bg-white/[0.03] p-5 sm:p-6 text-left transition-all duration-300 hover:-translate-y-1 min-h-[44px]"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0"
                    style={{ backgroundColor: `${subject.color}15`, color: subject.color }}
                  >
                    {subject.icon}
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-white">{subject.name}</h3>
                    <span
                      className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md"
                      style={{ backgroundColor: `${subject.color}15`, color: subject.color }}
                    >
                      {subject.badge}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed mb-3 line-clamp-2">{subject.desc}</p>
                <div className="flex items-center justify-between text-[10px] font-bold text-gray-600">
                  <span>{subject.pages} pages</span>
                  <span>{subject.time}</span>
                  <span className="text-amber-400">+{subject.pts} pts</span>
                </div>
              </button>
            ))}
          </div>

          <div className="flex justify-center pt-2">
            <button
              onClick={handleBack}
              className="flex items-center gap-2 text-gray-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest min-h-[44px] px-4"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back to Classes
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
