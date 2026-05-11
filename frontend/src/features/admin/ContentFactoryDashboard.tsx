import React, { useState, useEffect, useCallback } from 'react';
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
  job_status?: 'pending' | 'running' | 'completed' | 'failed' | 'idle';
  request_id?: string;
  topics_json: any;
  last_error?: string;
  provider?: string;
  duration_ms?: number;
}

type PipelineStatus = 'idle' | 'running' | 'completed' | 'partial' | 'failed' | 'stalled';

interface JobStats {
  total: number;
  completed: number;
  running: number;
  pending: number;
  failed: number;
}

interface MetricsData {
  jobsFailed: number;
  jobsProcessed: number;
  ai_enabled: boolean;
  worker_system_status: 'HEALTHY' | 'CRITICAL';
  success_rate: string;
  real_api_calls: number;
  failures_by_type: {
    QUOTA: number;
    TIMEOUT: number;
    INVALID_KEY: number;
    NETWORK: number;
    EMPTY_RESPONSE: number;
    LOW_QUALITY: number;
    PROVIDER_DOWN: number;
    UNKNOWN: number;
  };
  avg_duration: number;
  estimated_cost_usd: string;
  estimated_savings_usd: string;
}

interface ProviderHealth {
  [name: string]: {
    status: 'active' | 'cooling_down';
    failures_last_min: number;
    disabled_until: string | null;
    minutes_left: number;
  };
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

// PRODUCTION UTILITY: Prevent UI hanging on network drop
async function fetchWithTimeout(url: string, options: any = {}, timeout = 30000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

export const ContentFactoryDashboard: React.FC<ContentFactoryDashboardProps> = ({ 
  activeCourseId, 
  onReview
}) => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus>('idle');
  const [jobStats, setJobStats] = useState<JobStats | null>(null);
  const [systemMetrics, setSystemMetrics] = useState<MetricsData | null>(null);
  const [providerHealth, setProviderHealth] = useState<ProviderHealth | null>(null);
  const [lastUpdateTs, setLastUpdateTs] = useState<number>(Date.now());
  const [isStalled, setIsStalled] = useState(false);
  const [_error, setError] = useState<string | null>(null);

  // 1. Core Data Syncing
  const fetchState = useCallback(async () => {
    if (!activeCourseId) return;
    try {
      const apiUrl = getApiUrl();
      let session;
      try {
        const sessionRes = await supabase.auth.getSession();
        session = sessionRes.data.session;
        if (sessionRes.error) throw sessionRes.error;
      } catch (authErr: any) {
        console.error("🔑 Auth Session Error:", authErr.message);
        if (authErr.message?.includes("Refresh Token")) {
          setError("Your session has expired. Please log out and log in again to continue.");
          return;
        }
      }

      // Fetch units
      const resUnits = await fetchWithTimeout(`${apiUrl}/api/units?course_id=${activeCourseId}&_t=${Date.now()}`, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      const dataUnits = await resUnits.json();
      if (Array.isArray(dataUnits)) {
        setUnits(dataUnits as Unit[]);
      }

      // Fetch job stats
      const resStats = await fetchWithTimeout(`${apiUrl}/api/creator/jobs/${activeCourseId}?_t=${Date.now()}`, {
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

  const fetchMetrics = useCallback(async () => {
    try {
      const apiUrl = getApiUrl();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      
      const res = await fetchWithTimeout(`${apiUrl}/api/creator/metrics`, {
        headers: { 'Authorization': `Bearer ${session.access_token}` }
      });
      if (res.ok) {
        setSystemMetrics(await res.json());
      }

      // Fetch provider health (Step 2 Visibility)
      const resHealth = await fetchWithTimeout(`${apiUrl}/api/creator/provider-health`, {
        headers: { 'Authorization': `Bearer ${session?.access_token}` }
      });
      if (resHealth.ok) {
        setProviderHealth(await resHealth.json());
      }
    } catch (err) {
      console.error("❌ Metrics Sync Error:", err);
    }
  }, []);

  useEffect(() => {
    const syncAll = async () => {
      // Prevent parallel getSession() calls which cause 'steal' lock AbortErrors
      await fetchState();
      await fetchMetrics();
    };

    syncAll();

    const pollTimer = setInterval(() => {
      // Step 2 UX: Snappier polling when actively generating
      const isActivelyGenerating = isProcessing || safeUnits.some(u => u.status === 'generating');
      console.log(`[Factory] 🔄 Running ${isActivelyGenerating ? '10s' : '30s'} polling fallback...`);
      syncAll();
    }, isProcessing ? 10000 : 30000);

    // 2. Real-time Subscription (The core of the UI)
    const channel = supabase
      .channel(`factory-${activeCourseId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'units', filter: `course_id=eq.${activeCourseId}` },
        (payload) => {
           console.log("⚡ [Realtime] Unit updated:", payload.new);
           const updated = payload.new as Unit;
           setUnits(prev => prev.map(u => u.id === updated.id ? { ...u, ...updated } : u));
           
           // If final status reached, refresh full state for stats accuracy
           if (updated.status === 'generated' || updated.status === 'failed') {
             fetchState();
           }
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
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'generation_jobs', filter: `course_id=eq.${activeCourseId}` },
        () => {
           console.log("🔄 Job status changed. Refreshing state...");
           fetchState();
        }
      )
      .subscribe();

    // 2b. Window Focus Resync (Fixes Realtime drops when tab is backgrounded)
    const handleFocus = () => {
      console.log("[Factory] 🪟 Window focused. Re-syncing state...");
      fetchState();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      clearInterval(pollTimer);
      supabase.removeChannel(channel);
      window.removeEventListener('focus', handleFocus);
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
      
      const res = await fetchWithTimeout(`${apiUrl}/api/creator/queue-units`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ course_id: activeCourseId })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to queue units");
      
      // UI will automatically update via Webhooks
    } catch (err: any) {
      console.error("Queue Error:", err);
      setError(err.message);
      setPipelineStatus('idle');
      fetchState(); 
    }
  };

  // 4b. Retry Failed Units
  const handleRetryFailed = async () => {
    if (!activeCourseId) return;
    
    setIsStalled(false);
    setLastUpdateTs(Date.now());

    try {
      const apiUrl = getApiUrl();
      const { data: { session } } = await supabase.auth.getSession();
      
      const res = await fetchWithTimeout(`${apiUrl}/api/creator/retry-failed`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({ course_id: activeCourseId })
      });
      
      if (!res.ok) throw new Error("Failed to retry units");
      fetchState();
    } catch (err: any) {
      console.error("Retry Error:", err);
      setError(err instanceof Error ? err.message : String(err));
      setPipelineStatus('idle');
    }
  };

  // 5. Factory Reset & Finalization
  const handleFactoryReset = async () => {
    if (!window.confirm("⚠️ NUCLEAR OPTION: This will reset ALL units to 'pending' and clear generated content. Proceed?")) return;
    
    try {
      setPipelineStatus('idle');
      const { error: resetError } = await supabase
        .from('units')
        .update({ status: 'pending', content_markdown: null, quiz_json: [] })
        .eq('course_id', activeCourseId);

      if (resetError) throw resetError;
      
      const { error: jobError } = await supabase
        .from('generation_jobs')
        .delete()
        .eq('course_id', activeCourseId);

      if (jobError) throw jobError;

      const { error: courseError } = await supabase
        .from('courses')
        .update({ generation_status: 'draft' })
        .eq('id', activeCourseId);

      if (courseError) throw courseError;

      fetchState();
    } catch (err: any) {
      console.error("❌ Reset failed:", err.message);
    }
  };

  const handleFinalizeCourse = async () => {
    if (!activeCourseId) return;
    try {
      const { error } = await supabase
        .from('courses')
        .update({ generation_status: 'ready_for_review' })
        .eq('id', activeCourseId);
      
      if (error) throw error;
      fetchState();
    } catch (err: any) {
      console.error("❌ Finalization failed:", err.message);
      alert("Failed to finalize course status.");
    }
  };

  // Crash Guard: safeUnits
  const safeUnits = Array.isArray(units) ? units : [];
  
  // Strictly derived state: prevents UI from getting stuck if database status sync fails
  const isProcessing = pipelineStatus === 'running' || 
    units.some(u => u.status === 'generating' || u.job_status === 'running') || 
    (jobStats?.running || 0) > 0;
  const completedCount = safeUnits.filter(u => u.status === 'generated').length;
  const failedCount = safeUnits.filter(u => u.status === 'failed').length;
  const pendingCount = safeUnits.length - completedCount - failedCount;
  
  const allUnitsDone = safeUnits.length > 0 && (completedCount + failedCount) === safeUnits.length;
  const isStuckProcessing = pipelineStatus === 'running' && allUnitsDone && !isProcessing;

  const failureRate = systemMetrics ? (systemMetrics.jobsFailed / (systemMetrics.jobsProcessed + systemMetrics.jobsFailed || 1)) : 0;
  let healthState = 'Healthy';
  let healthColor = 'text-emerald-400';
  let healthIcon = '🟢';

  if (systemMetrics && systemMetrics.ai_enabled === false) {
    healthState = 'Critical (Stopped)';
    healthColor = 'text-rose-500';
    healthIcon = '🔴';
  } else if (failureRate > 0.4) {
    healthState = 'Critical';
    healthColor = 'text-rose-500';
    healthIcon = '🔴';
  } else if (failureRate > 0.2) {
    healthState = 'Degraded';
    healthColor = 'text-amber-500';
    healthIcon = '🟡';
  }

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
      {/* 🚀 HEADER & SYSTEM HEALTH */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-2">
        <div>
          <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-brand" />
            V-FACTORY <span className="text-brand">PRO</span>
          </h2>
          <div className="flex items-center gap-4 mt-2">
            <div className={`flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 ${healthColor}`}>
              <span className="text-xs">{healthIcon}</span>
              <span className="text-[10px] font-black uppercase tracking-widest">System Health: {healthState}</span>
            </div>
            {systemMetrics && (
              <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-4">
                <div className={`flex items-center gap-1 ${systemMetrics.worker_system_status === 'CRITICAL' ? 'text-rose-500 animate-pulse' : 'text-emerald-500'}`}>
                  <Activity className="w-3 h-3" />
                  WORKERS: {systemMetrics.worker_system_status}
                </div>
                <div>Real Cost: <span className="text-white">${systemMetrics.estimated_cost_usd}</span></div>
                <div title="Reliability over last 10 jobs">Reliability: <span className={Number(systemMetrics.success_rate) < 60 ? 'text-rose-500' : 'text-emerald-500'}>{systemMetrics.success_rate}%</span></div>
              </div>
            )}
          </div>
        </div>

        {/* PROVIDER HEALTH MONITOR (Step 2) */}
        {providerHealth && (
          <div className="flex gap-2">
            {Object.entries(providerHealth).map(([name, data]) => (
              <div key={name} className={`px-2 py-1 rounded-lg border text-[9px] font-black uppercase tracking-tighter ${
                data.status === 'active' ? 'bg-emerald-500/5 border-emerald-500/10 text-emerald-500/60' : 'bg-rose-500/10 border-rose-500/20 text-rose-500 animate-pulse'
              }`}>
                {name}: {data.status === 'active' ? 'Active' : `Cooling (${data.minutes_left}m)`}
              </div>
            ))}
          </div>
        )}
        
        <div className="flex gap-3">
          {systemMetrics && (
            <button 
              disabled={isProcessing}
              onClick={async () => {
                const apiUrl = getApiUrl();
                const { data: { session } } = await supabase.auth.getSession();
                await fetch(`${apiUrl}/api/creator/${systemMetrics.ai_enabled ? 'emergency-stop' : 'resume'}`, {
                  method: 'POST',
                  headers: { 'Authorization': `Bearer ${session?.access_token}` }
                });
                fetchMetrics();
              }}
              className={`p-3 rounded-2xl border transition-all ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''} ${systemMetrics.ai_enabled ? 'bg-rose-500/10 border-rose-500/20 text-rose-500 hover:bg-rose-500/20' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/20'}`}
              title={systemMetrics.ai_enabled ? "Stop AI Pipeline" : "Resume AI Pipeline"}
            >
              <PauseCircle className="w-5 h-5" />
            </button>
          )}
          <button 
            onClick={() => {
              setError(null);
              fetchState();
              fetchMetrics();
            }}
            className="p-3 rounded-2xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-all group"
            title="Force Refresh State"
          >
            <RefreshCcw className="w-5 h-5 group-active:rotate-180 transition-transform duration-500" />
          </button>
          <button 
            disabled={isProcessing}
            onClick={handleFactoryReset}
            className={`p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 hover:bg-rose-500/20 transition-all ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
            title={isProcessing ? "Cannot reset while processing" : "Nuclear Reset"}
          >
            <Trash2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 🛑 USER ACTION LOCK (Step 1) */}
      {isProcessing && (
        <div className="px-4 py-2 rounded-xl bg-brand/10 border border-brand/20 text-[10px] font-black text-brand uppercase tracking-widest text-center animate-pulse">
          🔒 Another operation is in progress. Controls are locked for consistency.
        </div>
      )}

      {/* 📊 FACTORY PROGRESS TRACKER */}
      {isProcessing && jobStats && (
        <div className="glass-card rounded-2xl border border-brand/20 bg-brand/[0.02] p-6 animate-in fade-in zoom-in duration-500">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Activity className="w-5 h-5 text-brand animate-pulse" />
              <p className="text-sm font-black text-white uppercase tracking-wider">Assembly Line Active</p>
            </div>
            <p className="text-xs font-bold text-gray-400">
              {completedCount} / {safeUnits.length} UNITS COMPLETE
            </p>
          </div>
          
          <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden mb-4">
            <div 
              className="h-full bg-brand shadow-[0_0_15px_rgba(100,116,255,0.5)] transition-all duration-1000 ease-out"
              style={{ width: `${(jobStats.completed / jobStats.total) * 100}%` }}
            />
          </div>

          <div className="flex gap-4">
            <div className="px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-tighter">Success: {jobStats.completed}</p>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-brand/10 border border-brand/20">
              <p className="text-[10px] font-black text-brand uppercase tracking-tighter">Running: {jobStats.running}</p>
            </div>
            {jobStats.failed > 0 && (
              <div className="px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20">
                <p className="text-[10px] font-black text-rose-500 uppercase tracking-tighter">Failed: {jobStats.failed}</p>
              </div>
            )}
          </div>
        </div>
      )}
      {/* 🔴 FAILURE ALERT BANNER */}
      {failedCount > 0 && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 flex flex-col md:flex-row items-center justify-between gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-rose-500" />
            </div>
            <div>
              <p className="text-lg font-black text-white leading-tight">Pipeline Fractured</p>
              <p className="text-sm text-rose-400/80 font-medium">{failedCount} units hit critical errors. AI logic or quotas may be exhausted.</p>
            </div>
          </div>
          <button 
            onClick={handleRetryFailed}
            className="w-full md:w-auto px-8 py-4 rounded-xl bg-rose-500 text-white font-black uppercase tracking-widest text-xs hover:bg-rose-600 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-rose-500/20 flex items-center justify-center gap-3"
          >
            <RefreshCcw className="w-4 h-4" />
            Retry All Failed
          </button>
        </div>
      )}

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
              {failedCount > 0 ? (
                <button 
                  onClick={handleRetryFailed}
                  className="px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 bg-amber-500 text-white shadow-lg shadow-amber-500/20 hover:scale-105 active:scale-95 transition-all"
                >
                  <RefreshCcw className="w-4 h-4" />
                  Retry {failedCount} Failed
                </button>
              ) : (
                <button 
                  onClick={handleQueueUnits}
                  disabled={safeUnits.length === 0 || completedCount === safeUnits.length || isProcessing}
                  className={`px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 transition-all shadow-lg
                    ${safeUnits.length > 0 && completedCount < safeUnits.length && !isProcessing
                      ? 'bg-brand text-white shadow-brand/20 hover:scale-105 active:scale-95' 
                      : 'bg-white/5 text-gray-600 cursor-not-allowed'}
                  `}
                >
                  <Play className="w-4 h-4 fill-current" />
                  Power Up Factory
                </button>
              )}
              
              {safeUnits.length > 0 && (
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
        {safeUnits.length === 0 ? (
          <div className="glass-card rounded-2xl border border-white/5 bg-white/[0.01] p-12 text-center">
            <AlertTriangle className="w-8 h-8 text-amber-500/40 mx-auto mb-4" />
            <h4 className="text-white font-bold mb-1">No units found for this draft</h4>
            <p className="text-gray-500 text-xs">Please return to the Architect tab and extract a curriculum blueprint first.</p>
          </div>
        ) : (
          safeUnits.map((unit) => {
            const isUnitRunning = unit.status === 'generating' || unit.job_status === 'running';
            const isUnitGenerated = unit.status === 'generated' || unit.job_status === 'completed';
            const isUnitFailed = unit.status === 'failed' || unit.job_status === 'failed';
            const isUnitPending = !isUnitRunning && !isUnitGenerated && !isUnitFailed;

            return (
              <div 
                key={unit.id}
                className={`glass-card rounded-2xl border transition-all p-6 flex items-center justify-between
                  ${isUnitRunning ? 'border-brand/40 bg-brand/[0.03] scale-[1.01] shadow-xl shadow-brand/10' : ''}
                  ${isUnitGenerated ? 'border-emerald-500/20 bg-emerald-500/[0.02]' : ''}
                  ${isUnitFailed ? 'border-rose-500/50 bg-rose-500/[0.05] shadow-lg shadow-rose-500/10' : ''}
                  ${isUnitPending ? 'border-white/5 bg-white/[0.01] opacity-60' : ''}
                `}
              >
              <div className="flex items-center gap-6">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center border font-black text-sm transition-all
                  ${isUnitRunning ? 'bg-brand text-white border-brand animate-pulse' : ''}
                  ${isUnitGenerated ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : ''}
                  ${isUnitFailed ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : ''}
                  ${isUnitPending ? 'bg-white/5 text-gray-500 border-white/10' : ''}
                `}>
                  {unit.unit_number || '??'}
                </div>
                <div>
                  <h4 className="font-bold text-white uppercase tracking-tight">{unit.title}</h4>
                  <div className="flex flex-col gap-1 mt-1">
                    <div className="flex items-center gap-3">
                      <p className={`text-[10px] font-bold uppercase tracking-widest ${
                        unit.status === 'generating' ? 'text-brand animate-pulse' :
                        unit.status === 'generated' ? 'text-emerald-500' :
                        unit.status === 'failed' ? 'text-rose-500' :
                        'text-gray-500'
                      }`}>
                        {isUnitRunning ? '⏳ Process Active' : 
                         isUnitGenerated ? `✅ Generated by ${unit.provider || 'AI'}` : 
                         isUnitFailed ? `❌ Failed (${unit.provider || 'AI'})` : 
                         '💤 In Queue'}
                      </p>
                      {unit.duration_ms && (
                        <span className="text-[10px] text-gray-600 font-bold">
                          • {Math.round(unit.duration_ms / 1000)}s
                        </span>
                      )}
                      {unit.status === 'failed' && unit.last_error && (
                        <span className="text-[9px] text-rose-400 truncate max-w-[150px] font-medium italic">
                          - {unit.last_error}
                        </span>
                      )}
                    </div>
                    
                    {/* Action Hints (Step 8 UX Upgrade) */}
                    <p className="text-[9px] font-black uppercase tracking-[0.1em] transition-all">
                      {isUnitFailed && <span className="text-rose-500/80">🔁 ACTION: CLICK RETRY BELOW</span>}
                      {isUnitGenerated && <span className="text-emerald-500/80">✅ ACTION: READY FOR REVIEW</span>}
                      {isUnitRunning && <span className="text-brand animate-pulse">⏳ ACTION: PROCESSING...</span>}
                      {isUnitPending && <span className="text-gray-600">💤 ACTION: IN QUEUE</span>}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {unit.status === 'failed' && (
                  <button 
                    onClick={handleRetryFailed}
                    className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-500 hover:bg-rose-500/20 transition-all"
                    title="Retry this unit"
                  >
                    <RefreshCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                
                {/* MANUAL OVERRIDES (Step 7) */}
                <div className="flex gap-1">
                  <button 
                    onClick={async () => {
                      const reason = prompt("Force mark as completed? Enter reason:");
                      if (!reason) return;
                      const { data: { session } } = await supabase.auth.getSession();
                      await fetch(`${getApiUrl()}/api/creator/force-complete/${unit.id}`, {
                        method: 'POST',
                        headers: { 
                          'Authorization': `Bearer ${session?.access_token}`,
                          'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ reason })
                      });
                      fetchState();
                    }}
                    className="p-1.5 rounded-lg bg-emerald-500/5 text-emerald-500/40 hover:text-emerald-500 hover:bg-emerald-500/10 transition-all"
                    title="Force Complete"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={async () => {
                      const reason = prompt("Force fail this unit? Enter reason:");
                      if (!reason) return;
                      const { data: { session } } = await supabase.auth.getSession();
                      await fetch(`${getApiUrl()}/api/creator/force-fail/${unit.id}`, {
                        method: 'POST',
                        headers: { 
                          'Authorization': `Bearer ${session?.access_token}`,
                          'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ reason })
                      });
                      fetchState();
                    }}
                    className="p-1.5 rounded-lg bg-rose-500/5 text-rose-500/40 hover:text-rose-500 hover:bg-rose-500/10 transition-all"
                    title="Force Fail"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </button>
                </div>

                {isUnitRunning && <Loader2 className="w-5 h-5 text-brand animate-spin" />}
                {isUnitGenerated && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                {isUnitFailed && <AlertTriangle className="w-5 h-5 text-rose-400" />}
                {isUnitPending && <div className="w-5 h-5 rounded-full border-2 border-white/10" />}
              </div>
              </div>
            );
          })
        )}
      </div>

      {/* FOOTER STATS & ACTIONS */}
      <div className="flex flex-col items-center gap-8 pt-8 border-t border-white/5">
         {/* Show button ONLY if all units are physically done */}
         {allUnitsDone && !isProcessing && (
           <div className="flex flex-col items-center gap-4">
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
             
             {isStuckProcessing && (
               <button 
                 onClick={handleFinalizeCourse}
                 className="text-[10px] font-black text-amber-500/60 hover:text-amber-500 uppercase tracking-widest transition-all"
               >
                 ⚠️ Pipeline status stuck? Click here to finalize.
               </button>
             )}
           </div>
         )}

         <div className="flex items-center justify-center gap-8">
            {[
              { label: 'Total Jobs', val: jobStats?.total || safeUnits.length },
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
