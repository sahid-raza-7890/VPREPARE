import { useState } from 'react';
import { supabase } from '../lib/supabase';

export function useAdmin() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const createCourse = async (courseData: any) => {
    setIsLoading(true);
    setError(null);
    setSuccessMsg(null);
    
    try {
      const { data, error: dbError } = await supabase
        .from('courses')
        .insert([courseData])
        .select();

      if (dbError) throw dbError;
      
      setSuccessMsg(`Course "${courseData.title}" created successfully!`);
      return data;
    } catch (err: any) {
      setError(err.message || 'Failed to create course');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return {
    createCourse,
    isLoading,
    error,
    successMsg,
  };
}
