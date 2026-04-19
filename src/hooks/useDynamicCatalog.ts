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
      const { data } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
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
    const channel = supabase.channel('public:courses')
      .on(
        'postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'courses' }, 
        () => fetchCatalog()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const mergedCatalog = useMemo(() => {
    const now = Date.now();
    const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

    // Convert DB courses to Subject format
    const dynamicSubjects: DynamicSubject[] = dbCourses.map(course => ({
      id: course.id,
      name: course.title,
      icon: '🧠', // Default AI icon
      color: '#8b5cf6', // Brand purple
      badge: 'AI Course',
      pages: course.content.modules?.length || 5,
      pts: 100, // Standard reward
      time: `${(course.content.modules?.length || 5) * 12}m`,
      desc: course.description,
      chapters: course.content.modules?.map((m: any) => ({
        name: m.title,
        topics: m.summary,
        video_url: m.video_url
      })) || [],
      isDynamic: true,
      isNew: (now - new Date(course.created_at).getTime()) < TWO_DAYS_MS,
      domain: course.content.domain || 'school'
    }));

    return {
      school: [...(SCHOOL_CATALOG.flatMap(c => c.subjects)), ...dynamicSubjects.filter(s => s.domain === 'school')],
      intermediate: [...(INTER_CATALOG.flatMap(g => [...g.years[1], ...g.years[2]])), ...dynamicSubjects.filter(s => s.domain === 'intermediate')],
      college: [...(COLLEGE_CATALOG.flatMap(d => d.branches.flatMap(b => b.subjects))), ...dynamicSubjects.filter(s => s.domain === 'college' || s.domain === 'professional')],
      all: dynamicSubjects
    };
  }, [dbCourses]);

  return { 
    ...mergedCatalog, 
    isLoading, 
    refetch: fetchCatalog 
  };
}
