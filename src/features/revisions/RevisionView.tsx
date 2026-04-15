import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../lib/api-client';
import { useAuth } from '../../hooks/useAuth';

type RevisionItem = {
  id: string;
  lesson_id: string;
  lesson_name: string;
  due_date: string;
  day_num: 1 | 3 | 7;
  completed: boolean;
  score: number | null;
  created_at: string;
};

const REWARD_MAP = { 1: 80, 3: 120, 7: 200 } as const;

const QUIZ_BANK = [
  { q: 'Which study approach best strengthens retention?', opts: ['Passive rereading', 'Spaced retrieval', 'Skipping revision', 'Only watching videos'], ans: 1 },
  { q: 'A 7/10 revision score means:', opts: ['Pass', 'Fail', 'Penalty', 'Refund'], ans: 0 },
  { q: 'Revision day 7 gives the highest bonus because it measures:', opts: ['Speed only', 'Longer-term recall', 'Ad engagement', 'Leaderboard rank'], ans: 1 },
  { q: 'Switching tabs during revision affects:', opts: ['Integrity', 'Theme', 'Font size', 'Course catalog'], ans: 0 },
  { q: 'Revision flow should update streak on:', opts: ['Every open', 'Pass or completion event', 'Only login', 'Never'], ans: 1 },
  { q: 'The revision queue is ordered by:', opts: ['Alphabetical title', 'Due urgency', 'Reward amount only', 'Random shuffle'], ans: 1 },
  { q: 'Day 1 revision is designed to:', opts: ['Replace the main quiz', 'Reinforce fresh memory', 'Trigger logout', 'Reset streak'], ans: 1 },
  { q: 'LAI stores:', opts: ['One global constant', 'Per-session learning quality', 'Only wallet balance', 'Only ranking'], ans: 1 },
  { q: 'Reward points must be calculated on:', opts: ['Frontend only', 'Backend', 'Local storage', 'CSS'], ans: 1 },
  { q: 'Overdue revisions should appear:', opts: ['Hidden', 'At the top of the list', 'Deleted instantly', 'Inside settings'], ans: 1 },
];

function daysOverdue(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  return Math.max(0, Math.floor(diff / 86400000));
}

export function RevisionView() {
  const { user, refreshProfile } = useAuth();
  const [revisions, setRevisions] = useState<RevisionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeRevision, setActiveRevision] = useState<RevisionItem | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ score: number; points: number; streak: number } | null>(null);

  const loadRevisions = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      const payload = await apiRequest<{ revisions: RevisionItem[] }>('/api/study/revisions');
      setRevisions(payload.revisions);
      setError('');
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to load revisions.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadRevisions();
  }, [user]);

  const dueCount = revisions.length;
  const quizQuestions = useMemo(() => QUIZ_BANK.sort(() => Math.random() - 0.5).slice(0, 10), [activeRevision?.id]);

  const startRevision = (revision: RevisionItem) => {
    setActiveRevision(revision);
    setQuestionIndex(0);
    setAnswers([]);
    setResult(null);
  };

  const submitRevision = async (nextAnswers: number[]) => {
    if (!activeRevision) return;
    const score = quizQuestions.reduce((sum, question, index) => sum + (nextAnswers[index] === question.ans ? 1 : 0), 0);

    try {
      setSubmitting(true);
      const payload = await apiRequest<{ points_earned: number; streak: number }>('/api/study/revision', {
        method: 'POST',
        body: JSON.stringify({
          revision_id: activeRevision.id,
          quiz_score: score,
          duration_sec: 600,
          scroll_depth: 100,
          tab_switches: 0,
        }),
      });
      setResult({ score, points: payload.points_earned, streak: payload.streak });
      await Promise.all([loadRevisions(), refreshProfile()]);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Failed to submit revision.');
    } finally {
      setSubmitting(false);
    }
  };

  const answerQuestion = (answer: number) => {
    const nextAnswers = [...answers];
    nextAnswers[questionIndex] = answer;
    setAnswers(nextAnswers);
    if (questionIndex < quizQuestions.length - 1) {
      setQuestionIndex((current) => current + 1);
      return;
    }
    void submitRevision(nextAnswers);
  };

  if (isLoading) {
    return <div className="text-sm text-gray-400">Loading revisions due today...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-300">Revision Queue</p>
          <h2 className="mt-2 text-3xl font-black text-white">Revisions Due Today ({dueCount})</h2>
          <p className="mt-2 text-sm text-gray-400">Day 1, 3, and 7 spaced repetition tasks are fetched from the backend and completed with server-side rewards.</p>
        </div>
      </div>

      {error ? <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div> : null}

      {!activeRevision ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {revisions.length ? (
            revisions.map((revision) => {
              const overdue = daysOverdue(revision.due_date);
              return (
                <div key={revision.id} className="rounded-[1.75rem] border border-white/10 bg-[rgb(var(--bg-card))] p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Day {revision.day_num} Revision</p>
                      <h3 className="mt-2 text-xl font-black text-white">{revision.lesson_name}</h3>
                    </div>
                    <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-black text-gray-300">
                      +{REWARD_MAP[revision.day_num]} pts
                    </span>
                  </div>
                  <p className={`mt-4 text-sm font-semibold ${overdue > 0 ? 'text-rose-300' : 'text-emerald-300'}`}>
                    {overdue > 0 ? `Overdue by ${overdue} day${overdue > 1 ? 's' : ''}` : 'Due: Today'}
                  </p>
                  <p className="mt-2 text-sm text-gray-400">{new Date(revision.due_date).toLocaleString()}</p>
                  <button
                    onClick={() => startRevision(revision)}
                    className="mt-6 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-slate-950"
                  >
                    Start Revision →
                  </button>
                </div>
              );
            })
          ) : (
            <div className="col-span-full rounded-[1.75rem] border border-dashed border-white/10 bg-white/5 p-8 text-center text-sm text-gray-400">
              No due revisions right now. Complete more quiz passes to schedule day 1, 3, and 7 reviews.
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-[2rem] border border-white/10 bg-[rgb(var(--bg-card))] p-6">
          {!result ? (
            <>
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-black uppercase tracking-[0.22em] text-cyan-300">Live revision quiz</p>
                  <h3 className="mt-2 text-2xl font-black text-white">{activeRevision.lesson_name}</h3>
                </div>
                <button onClick={() => setActiveRevision(null)} className="text-sm font-black text-gray-400">
                  Close
                </button>
              </div>

              <div className="mt-8">
                <p className="text-xs font-black uppercase tracking-[0.22em] text-gray-500">
                  Question {questionIndex + 1} of {quizQuestions.length}
                </p>
                <h4 className="mt-3 text-2xl font-black text-white">{quizQuestions[questionIndex].q}</h4>
                <div className="mt-6 space-y-3">
                  {quizQuestions[questionIndex].opts.map((option, index) => (
                    <button
                      key={option}
                      onClick={() => answerQuestion(index)}
                      disabled={submitting}
                      className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-4 text-left text-sm font-semibold text-white hover:border-cyan-400/40"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-center">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-emerald-300">Revision complete</p>
              <h3 className="mt-3 text-4xl font-black text-white">{result.score}/10</h3>
              <p className="mt-3 text-sm text-gray-300">
                +{result.points} points earned. Your streak is now {result.streak}.
              </p>
              <button
                onClick={() => {
                  setActiveRevision(null);
                  setResult(null);
                }}
                className="mt-6 rounded-2xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-slate-950"
              >
                Back to queue
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
