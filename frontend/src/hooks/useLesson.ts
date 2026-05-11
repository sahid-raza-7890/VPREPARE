import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface LessonContent {
  hook: string;
  analogies: {
    primary_cultural: { theme: string; story: string };
    universal_fallback: { theme: string; story: string };
  };
  technical_bridge: Array<{ analogy_element: string; technical_term: string; role: string }>;
  formal_definition: string;
  step_by_step_logic: string[];
  mermaid_diagram: string;
  real_world_application: string;
  quiz_questions: Array<{
    scenario: string;
    options: string[];
    correct_index: number;
    explanation: string;
  }>;
}

export function useLesson(courseId: string | undefined, topicTitle: string | undefined) {
  const [lesson, setLesson] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchLesson = async () => {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(courseId));
    if (!isUuid) {
      setLesson(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('lessons')
        .select('*')
        .eq('course_id', courseId)
        .eq('title', topicTitle)
        .maybeSingle();


      if (error) throw error;
      setLesson(data);
    } catch (err) {
      console.error('Error fetching lesson:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLesson();

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(courseId));
    if (!isUuid) return;

    // Subscribe to real-time updates for this specific topic
    const channel = supabase.channel(`lesson-${courseId}-${topicTitle}`)
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'lessons',
          filter: `course_id=eq.${courseId}`
        },
        (payload: any) => {
          if (payload.new && payload.new.title === topicTitle) {
            setLesson(payload.new);
          }
        }
      )
      .subscribe();


    return () => {
      supabase.removeChannel(channel);
    };
  }, [courseId, topicTitle]);

  return { lesson, isLoading, refetch: fetchLesson };
}
