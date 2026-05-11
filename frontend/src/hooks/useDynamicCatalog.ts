import { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { 
  SCHOOL_CATALOG, 
  INTER_CATALOG, 
  COLLEGE_CATALOG, 
  type Subject 
} from '../lib/courseCatalog';

export interface DynamicSubject extends Subject {
  isDynamic: boolean;
  isNew: boolean;
  domain: string;
  program?: string;
  branch?: string;
}

/**
 * useDynamicCatalog — Merges database courses into the hardcoded catalog.
 */
export function useDynamicCatalog() {
  const [dbCourses, setDbCourses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchCatalog = async () => {
    setIsLoading(true);
    try {
      const apiUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:8080'
        : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
      
      const response = await fetch(`${apiUrl}/api/courses`);
      const data = await response.json();
      setDbCourses(data || []);
    } catch (err) {
      console.error('Catalog fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();

    // Real-time subscription for instant updates when admin publishes
    const coursesChannel = supabase.channel(`public:courses:${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes', 
        { event: '*', schema: 'public', table: 'courses' }, 
        () => fetchCatalog()
      )
      .subscribe();

    // ✅ MISSION: V2 REAL-TIME INTEGRATION
    // Listen for unit changes to update content/counts instantly
    const unitsChannel = supabase.channel(`public:units:${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'units' },
        () => fetchCatalog()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(coursesChannel);
      supabase.removeChannel(unitsChannel);
    };
  }, []);

  const mergedCatalog = useMemo(() => {
    const now = Date.now();
    const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

    // Convert DB courses to Subject format
    const dynamicSubjects: DynamicSubject[] = dbCourses.map(course => {
      const units = course.units || [];
      const syllabus = course.syllabus_json || {};
      
      return {
        id: course.id,
        name: course.title,
        icon: '🧠', // Default AI icon
        color: '#8b5cf6', // Brand purple
        badge: 'AI Course',
        pages: units.length || 0,
        pts: 100, // Standard reward
        time: `${(units.length || 1) * 15}m`,
        desc: syllabus.course_summary || `Comprehensive course on ${course.subject}`,
        units: units.map((u: any) => ({
          name: u.title,
          topics: Array.isArray(u.topics_json) 
            ? u.topics_json.map((t: any) => typeof t === 'object' ? (t.topic_title || t.name) : t).join(', ')
            : 'Unit exploration',
          module_summary: u.content_markdown 
            ? u.content_markdown.replace(/^#+\s.*/gm, '').trim().split('\n\n').find((p: string) => p.trim().length > 30)?.trim().slice(0, 200) || null
            : null,
          topicsList: u.topics_json || [], 
          video_url: u.video_url || null,
          content_markdown: u.content_markdown || '',
          quiz_json: u.quiz_json || [],
          estimated_minutes: u.estimated_minutes || 10
        })) || [],
        isDynamic: true,
        isNew: (now - new Date(course.created_at).getTime()) < TWO_DAYS_MS,
        tier: course.tier || (course.subject?.toLowerCase().includes('computer') || course.subject?.toLowerCase().includes('engineering') || course.subject?.toLowerCase().includes('science') ? 'college' : 
                course.subject?.toLowerCase().includes('inter') || course.subject?.toLowerCase().includes('high') ? 'intermediate' : 'school'),
        domain: course.tier || (course.subject?.toLowerCase().includes('computer') || course.subject?.toLowerCase().includes('engineering') || course.subject?.toLowerCase().includes('science') ? 'college' : 
                course.subject?.toLowerCase().includes('inter') || course.subject?.toLowerCase().includes('high') ? 'intermediate' : 'school'),
        program: course.program || course.sub_category || null,
        branch: course.branch || null,
        classNum: syllabus.class_number || null
      };
    }).filter(s => Array.isArray(s.units) && s.units.length > 0);

    return {
      school: [...(SCHOOL_CATALOG.flatMap(c => c.subjects)), ...dynamicSubjects.filter(s => s.domain === 'school')],
      intermediate: [...(INTER_CATALOG.flatMap(g => [...g.years[1], ...g.years[2]])), ...dynamicSubjects.filter(s => s.domain === 'intermediate')],
      college: [...(COLLEGE_CATALOG.flatMap(d => d.branches.flatMap(b => b.subjects))), ...dynamicSubjects.filter(s => s.domain === 'college' || s.domain === 'professional')],
      all: dynamicSubjects
    };
  }, [dbCourses]);

  const stats = useMemo(() => {
    const totalCoursesList = [
      ...SCHOOL_CATALOG.flatMap(c => c.subjects),
      ...INTER_CATALOG.flatMap(g => [...g.years[1], ...g.years[2]]),
      ...COLLEGE_CATALOG.flatMap(d => d.branches.flatMap(b => b.subjects)),
      ...mergedCatalog.all
    ];

    return { totalCount: totalCoursesList.length };
  }, [mergedCatalog]);

  return { 
    ...mergedCatalog, 
    ...stats,
    isLoading, 
    refetch: fetchCatalog 
  };
}
