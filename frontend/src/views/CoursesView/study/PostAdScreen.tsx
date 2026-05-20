import React, { useEffect, useRef } from 'react';
import type { Subject } from '../../../lib/courseCatalog';
import { supabase } from '../../../lib/supabase';

interface PostAdScreenProps {
  view: string;
  subject: Subject | null;
  alreadyCompleted: boolean;
  adCountdown: number;
  setAdCountdown: (value: number | ((prev: number) => number)) => void;
  addPoints: (n: number) => void;
  onDone: () => void;
}

export const PostAdScreen: React.FC<PostAdScreenProps> = ({
  view,
  subject,
  alreadyCompleted,
  adCountdown,
  setAdCountdown,
  addPoints,
  onDone,
}) => {
  const rewardAppliedRef = useRef<string | number | null>(null);

  useEffect(() => {
    if (view !== 'post-ad') return undefined;
    setAdCountdown(8);
    const timer = window.setInterval(() => {
      setAdCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [setAdCountdown, view]);

  useEffect(() => {
    if (!subject || rewardAppliedRef.current === subject.id) return;
    rewardAppliedRef.current = subject.id;
    if (!alreadyCompleted) addPoints(subject.pts);

    const schedule = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session?.user) return;

        const today = new Date();
        const rows = [1, 3, 7].map((dayNum) => {
          const dueDate = new Date(today);
          dueDate.setDate(today.getDate() + dayNum);
          return { 
            user_id: session.user.id, 
            unit_id: subject.id, 
            unit_name: subject.name, 
            // Legacy fallbacks for DB constraints if not yet migrated
            lesson_id: subject.id,
            lesson_name: subject.name,
            subject_id: subject.id,
            subject_name: subject.name,
            day_num: dayNum, 
            due_date: dueDate.toISOString() 
          };
        });

        await supabase.from('revisions').insert(rows);
      } catch {
        // Best-effort scheduling only.
      }
    };

    void schedule();
  }, [addPoints, alreadyCompleted, subject]);

  if (!subject) return null;

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-[rgb(var(--bg-main))] p-6">
      <div className="w-full max-w-lg rounded-[32px] border border-white/10 bg-[rgb(var(--bg-card))] p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] bg-[#22c55e]/10 text-5xl text-[#22c55e]">✓</div>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.3em] text-[#22c55e]">Almost done!</p>
        <h2 className="mt-3 font-jakarta text-3xl font-black text-white">Great work on {subject.badge}!</h2>
        <p className="mt-2 text-sm text-gray-400">+{subject.pts} V-Rewards · Streak updated · Added to revision queue</p>

        <div className="mt-8 rounded-[28px] border border-dashed border-white/10 bg-gradient-to-br from-black via-[#121218] to-[#17171f] p-6">
          <div className="flex h-32 items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/5 text-sm font-black uppercase tracking-[0.3em] text-gray-500">
            [ Advertisement ]
          </div>
          <p className="mt-4 text-xs text-gray-500">Ad supports free learning on VprepаRe</p>
        </div>

        <div className="mt-8 flex justify-center">
          {adCountdown > 0 ? (
            <div className="inline-flex items-center gap-3 rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm font-black text-white">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#22c55e] border-t-transparent" />
              <span>{adCountdown}s</span>
            </div>
          ) : (
            <button type="button" onClick={onDone} className="rounded-2xl bg-[#22c55e] px-6 py-3 text-sm font-black text-black">
              Back to Courses ✓
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
