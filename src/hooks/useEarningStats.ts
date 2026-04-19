import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './useAuth';
import { EARNING_CONFIG } from '../lib/earningConstants';

interface EarningStats {
  totalVerifiedMinutes: number;
  totalReadingPts: number;
  totalInr: number;
  avgQualityScore: number;
  bestSessionPts: number;
  sessionCount: number;
}

/**
 * useEarningStats — Aggregate user earning data from study_sessions
 */
export function useEarningStats() {
  const { user } = useAuth();
  const [stats, setStats] = useState<EarningStats>({
    totalVerifiedMinutes: 0,
    totalReadingPts: 0,
    totalInr: 0,
    avgQualityScore: 0,
    bestSessionPts: 0,
    sessionCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    const userId = user.id;
    let ignore = false;

    async function loadStats() {
      try {
        setIsLoading(true);
        
        // Fetch aggregated data from study_sessions
        const { data, error: supabaseError } = await supabase
          .from('study_sessions')
          .select('verified_minutes, total_pts, quality_score')
          .eq('user_id', userId)
          .eq('completed', true);

        if (supabaseError) throw supabaseError;

        if (data && !ignore) {
          const totalVerifiedMinutes = data.reduce((sum, s) => sum + (s.verified_minutes || 0), 0);
          const totalPoints = data.reduce((sum, s) => sum + (s.total_pts || 0), 0);
          const avgQuality = data.length > 0
            ? data.reduce((sum, s) => sum + (Number(s.quality_score) || 0), 0) / data.length
            : 0;
          const bestSession = data.reduce((max, s) => Math.max(max, s.total_pts || 0), 0);

          setStats({
            totalVerifiedMinutes,
            totalReadingPts: totalPoints,
            totalInr: totalPoints * EARNING_CONFIG.INR_PER_POINT,
            avgQualityScore: avgQuality,
            bestSessionPts: bestSession,
            sessionCount: data.length,
          });
          setError(null);
        }
      } catch (err) {
        if (!ignore) {
          console.error('[EarningStats] Failed to load:', err);
          setError(err instanceof Error ? err.message : 'Failed to load earning stats');
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void loadStats();
    return () => {
      ignore = true;
    };
  }, [user]);

  return { ...stats, isLoading, error };
}
