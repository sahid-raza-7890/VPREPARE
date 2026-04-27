import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useUserStore } from '../store/userStore';
import { useAuth } from './useAuth';

/**
 * useRealtimeBroadcaster — Listens for platform-wide events (New Courses, Stories)
 * and triggers meaningful in-app notifications for the student.
 */
export function useRealtimeBroadcaster() {
  const { user, profile } = useAuth();
  const { addNotification } = useUserStore();

  useEffect(() => {
    if (!user) return;

    // Subscribe to new course publications
    const courseChannel = supabase.channel('broadcast:new_courses')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'courses' },
        (payload) => {
          const newCourse = payload.new as any;
          const courseDomain = newCourse.content?.domain || 'general';
          
          // Get profile from Zustand store for type-safe access
          const storeProfile = useUserStore.getState().profile;
          const userDomain = storeProfile.educationLevel?.toLowerCase() || 'general';

          // Notify only if domains match or it's a general course
          if (courseDomain === 'general' || courseDomain.includes(userDomain) || userDomain.includes(courseDomain)) {
            addNotification({
              title: `✨ New Course in ${newCourse.subject}!`,
              message: `"${newCourse.title}" is now available in your ${courseDomain} catalog. Check it out!`,
              type: 'success'
            });
          }
        }
      )
      .subscribe();

    // Subscribe to new stories
    const storyChannel = supabase.channel('broadcast:new_stories')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'stories' },
        (payload) => {
           const newStory = payload.new as any;
           addNotification({
             title: `📖 New Story Published!`,
             message: `"${newStory.title}" was just added to the technical library.`,
             type: 'info'
           });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(courseChannel);
      supabase.removeChannel(storyChannel);
    };
  }, [user, profile, addNotification]);
}
