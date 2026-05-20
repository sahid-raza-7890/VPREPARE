import React, { useEffect, useMemo, useState } from 'react';
import {
  COLLEGE_CATALOG,
  INTER_CATALOG,
  SCHOOL_CATALOG,
  type Subject,
} from '../../lib/courseCatalog';
import { useUserStore } from '../../store/userStore';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { CoursesCatalog } from './CoursesCatalog';
import { CollegeBranchList } from './college/CollegeBranchList';
import { CollegeDegreeList } from './college/CollegeDegreeList';
import { CollegeSubjectList } from './college/CollegeSubjectList';
import { SyllabusDrilldown as CollegeSyllabusDrilldown } from './college/SyllabusDrilldown';
import { InterOnboarding } from './intermediate/InterOnboarding';
import { InterSubjectList } from './intermediate/InterSubjectList';
import { SchoolClassList } from './school/SchoolClassList';
import { SchoolSubjectList } from './school/SchoolSubjectList';
import { SyllabusDrilldown } from './school/SyllabusDrilldown';
import { PostAdScreen } from './study/PostAdScreen';
import { PreAdScreen } from './study/PreAdScreen';
import { QuizEngine } from './study/QuizEngine';
import { ReadingScreen } from './study/ReadingScreen';
import { useDynamicCatalog } from '../../hooks/useDynamicCatalog';
import type { CourseView } from './types';

export const CoursesView: React.FC = () => {
  const { all: dynamicSubjects, totalCount } = useDynamicCatalog();
  const [view, setView] = useState<CourseView>('catalog');
  const [selectedClass, setSelectedClass] = useState<number | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<1 | 2>(1);
  const [selectedDegree, setSelectedDegree] = useState<string | null>(null);
  const [selectedBranch, setSelectedBranch] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [adCountdown, setAdCountdown] = useState(15);
  const [quizAnswers, setQuizAnswers] = useState<{ [k: number]: number }>({});
  const [quizScore, setQuizScore] = useState(0);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [topicTimer, setTopicTimer] = useState(300);
  const [questionTimer, setQuestionTimer] = useState(15);
  const [qIdx, setQIdx] = useState(0);
  const [tabWarnings, setTabWarnings] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [earningData, setEarningData] = useState({ readingPts: 0, verifiedMinutes: 0, qualityScore: 0 });

  const { user } = useAuth();

  const {
    completedUnits,
    completedModules,
    enrolledCourses,
    enrollInCourse,
    markModuleComplete,
    addPoints,
    deductPoints,
    setIsReadingMode,
  } = useUserStore();

  const allCourses = useMemo(() => {
    return [
      ...SCHOOL_CATALOG.flatMap(c => c.subjects),
      ...INTER_CATALOG.flatMap(g => [...g.years[1], ...g.years[2]]),
      ...COLLEGE_CATALOG.flatMap(d => d.branches.flatMap(b => b.subjects)),
      ...dynamicSubjects
    ];
  }, [dynamicSubjects]);

  const completedCount = useMemo(() => {
    return allCourses.filter(course => {
      if (!course.units || course.units.length === 0) return false;
      return course.units.every((unit: any) => {
        // Handle both static unit names and dynamic unit IDs
        const unitId = unit.id || unit.name; 
        return completedUnits.includes(unitId);
      });
    }).length;
  }, [allCourses, completedUnits]);

  useEffect(() => {
    setIsReadingMode(['pre-ad', 'reading', 'quiz', 'post-ad'].includes(view));
    return () => setIsReadingMode(false);
  }, [setIsReadingMode, view]);

  const resetStudy = () => {
    setQuizAnswers({});
    setQuizScore(0);
    setQuizSubmitted(false);
    setTopicTimer(300);
    setQuestionTimer(45);
    setQIdx(0);
    setTabWarnings(0);
    setAdCountdown(15);
    setSelectedSubject(null);
    setSelectedBranch(null);
    setSelectedDegree(null);
    setSelectedGroup(null);
    setSelectedClass(null);
    setSelectedYear(1);
  };

  const subjectDomainLabel = useMemo(() => {
    if (!selectedSubject) return 'Courses';
    if (SCHOOL_CATALOG.some((item) => item.subjects.some((subject) => subject.id === selectedSubject.id))) return 'School';
    if (INTER_CATALOG.some((item) => [...item.years[1], ...item.years[2]].some((subject) => subject.id === selectedSubject.id))) return 'Intermediate';
    return 'College';
  }, [selectedSubject]);

  const syllabusCrumbs = useMemo(() => {
    if (!selectedSubject) return [];
    if (subjectDomainLabel === 'School') {
      return [
        { label: 'Courses', onClick: () => setView('catalog') },
        { label: 'School', onClick: () => setView('school-classes') },
        { label: `Class ${selectedClass ?? '-'}`, onClick: () => setView('school-subjects') },
        { label: selectedSubject.name, onClick: () => undefined },
      ];
    }
    if (subjectDomainLabel === 'Intermediate') {
      return [
        { label: 'Courses', onClick: () => setView('catalog') },
        { label: 'Intermediate', onClick: () => setView('inter-groups') },
        { label: selectedGroup ?? '-', onClick: () => setView('inter-subjects') },
        { label: selectedSubject.name, onClick: () => undefined },
      ];
    }
    const degree = COLLEGE_CATALOG.find((item) => item.id === selectedDegree);
    const branch = degree?.branches.find((item) => item.id === selectedBranch);
    return [
      { label: 'Courses', onClick: () => setView('catalog') },
      { label: 'College', onClick: () => setView('college-degrees') },
      { label: degree?.label ?? '-', onClick: () => setView('college-branches') },
      { label: branch?.name ?? '-', onClick: () => setView('college-subjects') },
      { label: selectedSubject.name, onClick: () => undefined },
    ];
  }, [selectedBranch, selectedClass, selectedDegree, selectedGroup, selectedSubject, subjectDomainLabel]);

  const startSubject = async () => {
    if (!selectedSubject) return;
    enrollInCourse(selectedSubject.id);

    // Create a study session in Supabase
    let newSessionId: string | null = null;
    if (user?.id && selectedSubject) {
      try {
        // Validate if subject ID is a UUID (for DB courses) or integer (for hardcoded)
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(selectedSubject.id));
        
        if (isUuid) {
          const { data } = await supabase.from('study_sessions').insert({
            user_id: user.id,
            course_id: selectedSubject.id,
            start_time: new Date().toISOString(),
          }).select('id').single();
          if (data?.id) newSessionId = data.id;
        } else {
          console.log('Skipping study_sessions insert for hardcoded course:', selectedSubject.id);
        }
      } catch (e) {
        console.error('Failed to create study session:', e);
      }
    }

    setSessionId(newSessionId);
    setEarningData({ readingPts: 0, verifiedMinutes: 0, qualityScore: 0 });

    setView('reading');
  };

  const markCurrentSubjectComplete = (score: number) => {
    if (!selectedSubject) return;
    markModuleComplete(
      {
        id: selectedSubject.id,
        title: selectedSubject.name,
        subject: selectedSubject.badge,
        reward: selectedSubject.pts,
      },
      Math.round((score / 10) * 100),
    );
  };

  return (
    <div className="animate-[slide-up-fade_0.4s_ease-out] relative flex h-full w-full flex-col">
      {view === 'catalog' && (
        <CoursesCatalog
          completedCount={completedCount}
          totalCount={totalCount}
          onGoCatalog={() => setView('catalog')}
          onGoSchool={() => setView('school-classes')}
          onGoIntermediate={() => setView('inter-groups')}
          onGoCollege={() => setView('college-degrees')}
          onSelectSubject={(subject) => {
            setSelectedSubject(subject);
            setView('syllabus');
          }}
        />
      )}
      {view === 'school-classes' && (
        <SchoolClassList
          onGoCatalog={() => setView('catalog')}
          onGoSchool={() => setView('school-classes')}
          onSelectClass={(classNum) => {
            setSelectedClass(classNum);
          }}
          onSelectSubject={(subject) => {
            setSelectedSubject(subject);
            setView('syllabus');
          }}
        />
      )}
      {view === 'school-subjects' && (
        <SchoolSubjectList
          selectedClass={selectedClass}
          onGoCatalog={() => setView('catalog')}
          onGoSchool={() => setView('school-classes')}
          onSelectSubject={(subject) => {
            setSelectedSubject(subject);
            setView('syllabus');
          }}
        />
      )}
      {view === 'inter-groups' && (
        <InterOnboarding
          onGoCatalog={() => setView('catalog')}
          onGoIntermediate={() => setView('inter-groups')}
          onComplete={(year, _boardId, streamId) => {
            setSelectedYear(year);
            setSelectedGroup(streamId);
            setView('inter-subjects');
          }}
        />
      )}
      {view === 'inter-subjects' && (
        <InterSubjectList
          selectedGroup={selectedGroup}
          selectedYear={selectedYear}
          onGoCatalog={() => setView('catalog')}
          onGoIntermediate={() => setView('inter-groups')}
          onSetYear={setSelectedYear}
          onSelectSubject={(subject) => {
            setSelectedSubject(subject);
            setView('syllabus');
          }}
        />
      )}
      {view === 'college-degrees' && (
        <CollegeDegreeList
          onGoCatalog={() => setView('catalog')}
          onGoCollege={() => setView('college-degrees')}
          onSelectDegree={(degreeId) => {
            setSelectedDegree(degreeId);
            setView('college-branches');
          }}
        />
      )}
      {view === 'college-branches' && (
        <CollegeBranchList
          selectedDegree={selectedDegree}
          onGoCatalog={() => setView('catalog')}
          onGoCollege={() => setView('college-degrees')}
          onSelectBranch={(branchId) => {
            setSelectedBranch(branchId);
            setView('college-subjects');
          }}
        />
      )}
      {view === 'college-subjects' && (
        <CollegeSubjectList
          selectedDegree={selectedDegree}
          selectedBranch={selectedBranch}
          onGoCatalog={() => setView('catalog')}
          onGoCollege={() => setView('college-degrees')}
          onGoDegree={() => setView('college-branches')}
          onSelectSubject={(subject) => {
            setSelectedSubject(subject);
            setView('syllabus');
          }}
        />
      )}
      {view === 'syllabus' && subjectDomainLabel !== 'College' && (
        <SyllabusDrilldown
          crumbs={syllabusCrumbs}
          subject={selectedSubject}
          enrolled={selectedSubject ? enrolledCourses.includes(selectedSubject.id) : false}
          completed={selectedSubject ? completedUnits.includes(selectedSubject.id) : false}
          onStart={startSubject}
        />
      )}
      {view === 'syllabus' && subjectDomainLabel === 'College' && (
        <CollegeSyllabusDrilldown
          crumbs={syllabusCrumbs}
          subject={selectedSubject}
          enrolled={selectedSubject ? enrolledCourses.includes(selectedSubject.id) : false}
          completed={selectedSubject ? completedUnits.includes(selectedSubject.id) : false}
          onStart={startSubject}
        />
      )}
      {view === 'pre-ad' && (
        <PreAdScreen
          view={view}
          subject={selectedSubject}
          adCountdown={adCountdown}
          setAdCountdown={setAdCountdown}
          onStart={() => setView('reading')}
        />
      )}
      {view === 'reading' && (
        <ReadingScreen
          subject={selectedSubject}
          domainLabel={subjectDomainLabel}
          topicTimer={topicTimer}
          setTopicTimer={setTopicTimer}
          sessionId={sessionId}
          onEarningUpdate={setEarningData}
          onExit={() => setView('syllabus')}
          onFinish={() => setView('quiz')}
        />
      )}
      {view === 'quiz' && (
        <QuizEngine
          subject={selectedSubject}
          qIdx={qIdx}
          setQIdx={setQIdx}
          questionTimer={questionTimer}
          setQuestionTimer={setQuestionTimer}
          quizAnswers={quizAnswers}
          setQuizAnswers={setQuizAnswers}
          quizScore={quizScore}
          setQuizScore={setQuizScore}
          quizSubmitted={quizSubmitted}
          setQuizSubmitted={setQuizSubmitted}
          tabWarnings={tabWarnings}
          setTabWarnings={setTabWarnings}
          sessionId={sessionId}
          earningData={earningData}
          onDeductPoints={deductPoints}
          onMarkComplete={markCurrentSubjectComplete}
          onContinue={() => {
            setAdCountdown(8);
            setView('post-ad');
          }}
          onRetry={() => {
            setQuizAnswers({});
            setQuizSubmitted(false);
            setQuizScore(0);
            setQIdx(0);
          }}
          onReread={() => {
            setQuizAnswers({});
            setQuizSubmitted(false);
            setQuizScore(0);
            setQIdx(0);
            setView('reading');
          }}
        />
      )}
      {view === 'post-ad' && (
        <PostAdScreen
          view={view}
          subject={selectedSubject}
          alreadyCompleted={selectedSubject ? completedModules.includes(selectedSubject.id) : false}
          adCountdown={adCountdown}
          setAdCountdown={setAdCountdown}
          addPoints={addPoints}
          onDone={() => {
            setView('catalog');
            resetStudy();
          }}
        />
      )}
    </div>
  );
};
