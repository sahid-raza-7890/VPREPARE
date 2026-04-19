import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { apiRequest } from '../lib/api-client';
import { useAuth } from './useAuth';

export interface DashboardData {
  overallLai: number;
  laiHistory: Array<{ lai_score: number | null; created_at: string; subject_name?: string | null }>;
  weeklyPoints: Array<{ day: string; pts: number; studied: boolean }>;
}

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function useDashboardData() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData>({
    overallLai: 0,
    laiHistory: [],
    weeklyPoints: [],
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

    async function load() {
      let nextWeeklyPoints: DashboardData['weeklyPoints'] = [];

      try {
        setIsLoading(true);
        const transactionsQuery = await supabase
          .from('transactions')
          .select('points, created_at')
          .eq('user_id', userId)
          .gt('points', 0)
          .gte('created_at', startOfDay(new Date(Date.now() - 6 * 86400000)).toISOString());

        // Silently ignore schema-cache / table-not-found errors
        const txRows = (transactionsQuery.error?.message?.includes('schema cache') || transactionsQuery.error?.code === 'PGRST205')
          ? []
          : (transactionsQuery.data ?? []);

        const baseDates = Array.from({ length: 7 }, (_, index) => {
          const date = startOfDay(new Date(Date.now() - (6 - index) * 86400000));
          return {
            key: date.toISOString().slice(0, 10),
            day: WEEKDAY_LABELS[date.getDay()],
            pts: 0,
            studied: false,
          };
        });

        for (const tx of txRows) {
          const key = tx.created_at.slice(0, 10);
          const bucket = baseDates.find((item) => item.key === key);
          if (bucket) {
            bucket.pts += tx.points;
            bucket.studied = true;
          }
        }

        nextWeeklyPoints = baseDates;

        // Try backend LAI, but don't crash if it's unavailable
        let overallLai = 0;
        let laiHistory: DashboardData['laiHistory'] = [];
        try {
          const lai = await apiRequest<{ overall: number; history: DashboardData['laiHistory'] }>('/api/study/lai');
          overallLai = lai.overall;
          laiHistory = lai.history;
        } catch {
          // Backend not reachable — show zero LAI, no crash
        }

        if (!ignore) {
          setData({
            overallLai,
            laiHistory,
            weeklyPoints: nextWeeklyPoints,
          });
          setError(null);
        }
      } catch (nextError) {
        if (!ignore) {
          setData((current) => ({
            ...current,
            weeklyPoints: nextWeeklyPoints.length ? nextWeeklyPoints : current.weeklyPoints,
          }));
          const msg = nextError instanceof Error ? nextError.message : 'Failed to load dashboard data.';
          // Don't surface schema cache errors to users
          if (!msg.includes('schema cache') && !msg.includes('PGRST205')) {
            setError(msg);
          }
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void load();
    return () => {
      ignore = true;
    };
  }, [user]);

  return { ...data, isLoading, error };
}
