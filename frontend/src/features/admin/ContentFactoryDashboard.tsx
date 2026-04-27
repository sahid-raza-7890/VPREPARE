import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { 
  Sparkles, CheckCircle2, AlertTriangle, 
  Loader2, Play, Activity, List, ArrowRight,
  RefreshCcw, Trash2, PauseCircle
} from 'lucide-react';

interface Unit {
  id: string;
  unit_number: number;
  title: string;
  status: 'pending' | 'generating' | 'generated' | 'failed';
  topics_json: any;
}

type PipelineStatus = 'idle' | 'running' | 'completed' | 'partial' | 'failed' | 'stalled';

interface JobStats {
  total: number;
  completed: number;
  running: number;
  pending: number;
  failed: number;
}

interface ContentFactoryDashboardProps {
  activeCourseId: string | null;
  onClose?: () => void;
  onReview?: (courseId: string) => void;
}

const getApiUrl = () => 
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:8080'
    : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const ContentFactoryDashboard: React.FC<ContentFactoryDashboardProps> = ({ 
  activeCourseId, 
  onReview
}) => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus>('idle');
  const [jobStats, setJobStats] = useState<JobStats | null>(null);
  const [lastUpdateTs, setLastUpdateTs] = useState<number>(Date.now());
  const [isStalled, setIsStalled] = useState(false);

  // 1. Core Data Syncing
  const fetchState = useCallback(async () => {
    if (!activeCourseId) return;
    try {
      const apiUrl = getApiUrl();
      const { data: { session } } = await supabase.auth.getSession();

      // Fetch units
      const resUnits = await fetch(`${apiUrl}/api/units?course_id=${activeCourseId}`, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      const dataUnits = await resUnits.json();
      if (Array.isArray(dataUnits)) {
        setUnits(dataUnits as Unit[]);
      }

      // Fetch job stats
      const resStats = await fetch(`${apiUrl}/api/creator/jobs/${activeCourseId}`, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      if (resStats.ok) {
        setJobStats(await resStats.json());
      }

      // Fetch course status
      const { data: courseData } = await supabase
        .from('courses')
        .select('generation_status')
        .eq('id', activeCourseId)
        .single();

      if (courseData?.generation_status) {
        let status = courseData.generation_status;
        if (status === 'processing') status = 'running';
        if (status === 'ready_for_review') status = 'completed';
        setPipelineStatus(status as PipelineStatus);
      }
      
      setLastUpdateTs(Date.now());
      setIsStalled(false);
    } catch (err) {
      console.error("❌ Factory Sync Error:", err);
    }
  }, [activeCourseId]);

  useEffect(() => {
    fetchState();

    // 2. Real-time Subscription (The core of the UI)
    const channel = supabase
      .channel(`factory-${activeCourseId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'units', filter: `course_id=eq.${activeCourseId}` },
        () => {
           console.log("🔄 Units changed. Refreshing state...");
           fetchState();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'courses', filter: `id=eq.${activeCourseId}` },
        () => {
           console.log("🔄 Course changed. Refreshing state...");
           fetchState();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeCourseId, fetchState]);

  // 3. Stall Protection (30s)
  useEffect(() => {
    if (pipelineStatus !== 'running') {
      setIsStalled(false);
      return;
    }
    
    const interval = setInterval(() => {
      if (Date.now() - lastUpdateTs > 30000) {
        setIsStalled(true);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [pipelineStatus, lastUpdateTs]);


  // 4. Trigger Queue (Single Action)
  const handleQueueUnits = async () => {
    if (!activeCourseId) return;
    
    setPipelineStatus('running');
    setIsStalled(false);
    setLastUpdateTs(Date.now());

    try {
      const apiUrl = getApiUrl();
      const { data: { session } } = await supabase.auth.getSession();
      
      const res = await fetch(`${apiUrl}/api/creator/queue-units`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ course_id: activeCourseId })
      });
      
      if (!res.ok) throw new Error("Failed to queue units");
      
      // UI will automatically update via Webhooks
    } catch (err) {
      console.error("Queue Error:", err);
      setPipelineStatus('failed');
    }
  };

  // 5. Factory Reset
  const handleFactoryReset = async () => {
    if (!window.confirm("⚠️ NUCLEAR OPTION: This will reset ALL units to 'pending' and clear generated content. Proceed?")) return;
    
    try {
      setPipelineStatus('idle');
      await supabase
        .from('units')
        .update({ status: 'pending', content_markdown: null, quiz_json: [] })
        .eq('course_id', activeCourseId);
      
      await supabase
        .from('generation_jobs')
        .delete()
        .eq('course_id', activeCourseId);

      await supabase
        .from('courses')
        .update({ generation_status: 'draft' })
        .eq('id', activeCourseId);

      fetchState();
    } catch (err: any) {
      console.error("❌ Reset failed:", err.message);
    }
  };

  const isProcessing = pipelineStatus === 'running';
  const completedCount = units.filter(u => u.status === 'generated').length;
  const failedCount = units.filter(u => u.status === 'failed').length;
  const pendingCount = units.length - completedCount - failedCount;

  if (!activeCourseId) {
    return (
      <div className="glass-card rounded-[2rem] border border-white/10 bg-white/[0.02] p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-6 opacity-40">
          <List className="w-8 h-8 text-white" />
        </div>
        <h3 className="text-xl font-black text-white mb-2">No active blueprint</h3>
        <p className="text-gray-500 text-sm max-w-xs mx-auto mb-8">
          Extract a syllabus structure in the Architect tab to initialize the Content Factory.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* STALL WARNING BANNER */}
      {isStalled && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <PauseCircle className="w-6 h-6 text-amber-400 shrink-0" />
            <div>
              <p className="text-sm font-bold text-amber-400">⚠️ Pipeline Delayed</p>
              <p className="text-xs text-amber-400/70 mt-1">No updates received in 30 seconds. The background worker may be retrying or restarting.</p>
            </div>
          </div>
          <div className="flex gap-2">
             <button onClick={fetchState} className="px-4 py-2 bg-amber-500/20 text-amber-400 rounded-lg text-xs font-bold hover:bg-amber-500/30">
               Refresh Status
             </button>
             <button onClick={handleQueueUnits} className="px-4 py-2 bg-white/10 text-white rounded-lg text-xs font-bold hover:bg-white/20">
               Force Retry
             </button>
          </div>
        </div>
      )}

      {/* HEADER SECTION */}
      <div className="glass-card rounded-[2rem] border border-white/10 bg-white/[0.02] p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full bg-brand/5 blur-[100px] pointer-events-none" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <Activity className="w-5 h-5 text-brand" />
            <h2 className="text-2xl font-black text-white tracking-tighter">Granular Factory <span className="text-brand text-xs uppercase ml-2 tracking-widest px-2 py-0.5 bg-brand/10 border border-brand/20 rounded-md">V2 Engine</span></h2>
          </div>
          <p className="text-gray-500 text-sm max-w-md leading-relaxed">
            Asynchronous job orchestration with multi-provider fallback and caching.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-4 flex-wrap">
          {isProcessing ? (
            <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-brand/10 border border-brand/30">
              <Loader2 className="w-4 h-4 text-brand animate-spin" />
              <span className="text-[10px] font-black uppercase tracking-widest text-brand">
                {jobStats ? `Processing (${jobStats.completed}/${jobStats.total})` : 'Processing...'}
              </span>
            </div>
          ) : (
            <>
              <button 
                onClick={handleQueueUnits}
                disabled={units.length === 0 || pipelineStatus === 'completed'}
                className={`px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 transition-all shadow-lg
                  ${units.length > 0 && pipelineStatus !== 'completed'
                    ? 'bg-brand text-white shadow-brand/20 hover:scale-105 active:scale-95' 
                    : 'bg-white/5 text-gray-600 cursor-not-allowed'}
                `}
              >
                {failedCount > 0 ? <RefreshCcw className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                {failedCount > 0 ? 'Retry Failed' : 'Power Up Factory'}
              </button>
              
              {units.length > 0 && (
                <button 
                  onClick={handleFactoryReset}
                  className="px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500 hover:text-white transition-all shadow-lg shadow-rose-500/5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Restart Fresh
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* ASSEMBLY LINE (UNITS) */}
      <div className="grid grid-cols-1 gap-4">
        {units.length === 0 ? (
          <div className="glass-card rounded-2xl border border-white/5 bg-white/[0.01] p-12 text-center">
            <AlertTriangle className="w-8 h-8 text-amber-500/40 mx-auto mb-4" />
            <h4 className="text-white font-bold mb-1">No units found for this draft</h4>
            <p className="text-gray-500 text-xs">Please return to the Architect tab and extract a curriculum blueprint first.</p>
          </div>
        ) : (
          units.map((unit) => (
            <div 
              key={unit.id}
              className={`glass-card rounded-2xl border transition-all p-6 flex items-center justify-between
                ${unit.status === 'generating' ? 'border-brand/50 bg-brand/5 animate-pulse' : 
                  unit.status === 'generated' ? 'border-emerald-500/20 bg-emerald-500/[0.02]' : 
                  unit.status === 'failed' ? 'border-rose-500/20 bg-rose-500/[0.02]' : 
                  'border-white/5 bg-white/[0.01] opacity-60'}
              `}
            >
              <div className="flex items-center gap-6">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm
                  ${unit.status === 'generating' ? 'bg-brand text-white' : 
                    unit.status === 'generated' ? 'bg-emerald-500/20 text-emerald-400' : 
                    unit.status === 'failed' ? 'bg-rose-500/20 text-rose-400' : 
                    'bg-white/5 text-gray-600'}
                `}>
                  {unit.unit_number}
                </div>
                <div>
                  <h4 className="font-bold text-white uppercase tracking-tight">{unit.title}</h4>
                  <p className="text-[10px] text-gray-500 font-medium uppercase tracking-widest mt-1">
                    {unit.status === 'generating' ? 'Generating Content & MCQs...' : 
                     unit.status === 'generated' ? 'Unit Content Ready' : 
                     unit.status === 'failed' ? 'Generation Failed' : 
                     'Awaiting Background Worker'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {unit.status === 'generating' && <Loader2 className="w-5 h-5 text-brand animate-spin" />}
                {unit.status === 'generated' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                {unit.status === 'failed' && <AlertTriangle className="w-5 h-5 text-rose-400" />}
                {unit.status === 'pending' && <div className="w-5 h-5 rounded-full border-2 border-white/10" />}
              </div>
            </div>
          ))
        )}
      </div>

      {/* FOOTER STATS & ACTIONS */}
      <div className="flex flex-col items-center gap-8 pt-8 border-t border-white/5">
         {!isProcessing && pipelineStatus === 'completed' && (
           <button
             onClick={() => {
                if (failedCount > 0) {
                    alert("All units must be generated before publishing.");
                    return;
                }
                onReview?.(activeCourseId);
             }}
             className="px-10 py-5 bg-gradient-to-r from-brand to-emerald-500 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-xl shadow-brand/20 flex items-center gap-3 group"
           >
             <CheckCircle2 className="w-5 h-5" />
             Review & Publish Blueprint
             <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
           </button>
         )}

         <div className="flex items-center justify-center gap-8">
            {[
              { label: 'Total Jobs', val: jobStats?.total || units.length },
              { label: 'Completed', val: `${completedCount}` },
              { label: 'Pending', val: `${pendingCount}` },
              { label: 'Failed', val: `${failedCount}` }
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest mb-1">{stat.label}</p>
                <p className="text-xs font-bold text-white">{stat.val}</p>
              </div>
            ))}
         </div>
      </div>
    </div>
  );
};
