import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../lib/supabase';
import { 
  Sparkles, CheckCircle2, AlertTriangle, 
  Loader2, Play, Activity, List, ArrowRight,
  RefreshCcw, Trash2, Zap, PauseCircle, Timer
} from 'lucide-react';

interface Unit {
  id: string;
  unit_number: number;
  title: string;
  status: 'pending' | 'generating' | 'generated' | 'failed';
  topics_json: any;
}

type PipelineStatus = 'idle' | 'running' | 'cooldown' | 'completed' | 'partial' | 'paused_quota' | 'failed';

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
  onClose,
  onReview
}) => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [sourceMaterial, setSourceMaterial] = useState<string>('');
  const [pipelineStatus, setPipelineStatus] = useState<PipelineStatus>('idle');
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const [currentUnitIndex, setCurrentUnitIndex] = useState(0);
  const [quotaMessage, setQuotaMessage] = useState<string | null>(null);

  // 1. Initial Fetch
  useEffect(() => {
    if (!activeCourseId) return;

    const fetchData = async () => {
      try {
        const apiUrl = getApiUrl();
        const { data: { session } } = await supabase.auth.getSession();

        console.log(`📥 Factory: Fetching units for course ${activeCourseId}...`);
        const res = await fetch(`${apiUrl}/api/units?course_id=${activeCourseId}`, {
          headers: { 'Authorization': `Bearer ${session?.access_token}` }
        });
        const data = await res.json();
        
        if (Array.isArray(data)) {
          console.log(`✅ Factory: Received ${data.length} units.`);
          setUnits(data as Unit[]);
        } else {
          console.error("❌ Factory: Units data is not an array:", data);
          setUnits([]);
        }

        const { data: courseData } = await supabase
          .from('courses')
          .select('source_material, generation_status')
          .eq('id', activeCourseId)
          .single();

        if (courseData) {
          setSourceMaterial(courseData.source_material || '');
          if (courseData.generation_status) {
            setPipelineStatus(courseData.generation_status as PipelineStatus);
            if (courseData.generation_status === 'paused_quota') {
               setQuotaMessage("Daily AI limit was reached. Retry failed units when quota resets.");
            } else if (courseData.generation_status === 'processing' || courseData.generation_status === 'running') {
               setIsProcessing(true); // If it's already processing somewhere, lock UI
            }
          }
        }

      } catch (err) {
        console.error("❌ Factory: Data fetch failed:", err);
      }
    };

    fetchData();

    // Real-time listener for unit updates
    const channel = supabase
      .channel(`factory-${activeCourseId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'units', filter: `course_id=eq.${activeCourseId}` },
        (payload) => {
          setUnits(prev => prev.map(u => u.id === payload.new.id ? { ...u, status: payload.new.status } : u));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeCourseId]);

  // Helper: compute final pipeline status from unit states
  const computeFinalStatus = useCallback((currentUnits: Unit[]): PipelineStatus => {
    const generated = currentUnits.filter(u => u.status === 'generated').length;
    const failed = currentUnits.filter(u => u.status === 'failed').length;
    const total = currentUnits.length;

    if (generated === total) return 'completed';
    if (generated > 0 && failed > 0) return 'partial';
    if (failed === total) return 'failed';
    return 'idle';
  }, []);

  // 2. Sequential Generation Loop — FAULT-TOLERANT + QUOTA-SAFE
  const startFactory = async (targetUnits?: Unit[]) => {
    if (!activeCourseId || isProcessing || units.length === 0) return;
    
    const unitsToProcess = targetUnits || units;
    if (unitsToProcess.length === 0) return;

    console.log(`🚀 Factory ignition! Processing ${unitsToProcess.length} units with 7s cooldown.`);
    setIsProcessing(true);
    setPipelineStatus('running');
    setQuotaMessage(null);

    const apiUrl = getApiUrl();
    const { data: { session } } = await supabase.auth.getSession();

    try {
        for (let i = 0; i < unitsToProcess.length; i++) {
          const unit = unitsToProcess[i];

          // Skip already generated units (unless this is a targeted retry/reset)
          if (!targetUnits && unit.status === 'generated') continue;

          setCurrentUnitIndex(i);

          // Update Local UI to 'generating'
          setUnits(prev => prev.map(u => u.id === unit.id ? { ...u, status: 'generating' } : u));

          try {
            console.log(`➡️ Processing unit: ${unit.title} (${unit.unit_number})`);

            const response = await fetch(`${apiUrl}/api/creator/generate-unit`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session?.access_token}`
              },
              body: JSON.stringify({
                course_id: activeCourseId,
                unit_number: unit.unit_number,
                topics_json: unit.topics_json,
                source_material: sourceMaterial
              })
            });

            const data = await response.json();

            if (!response.ok) {
              throw new Error(data.error || 'Unit generation failed');
            }
            
            console.log(`✅ Completed unit: ${unit.title}`);
            setUnits(prev => prev.map(u => u.id === unit.id ? { ...u, status: 'generated' } : u));

          } catch (err: any) {
            console.error(`❌ Failed unit: ${unit.title}:`, err.message);
            setUnits(prev => prev.map(u => u.id === unit.id ? { ...u, status: 'failed' } : u));
          }

          // ⏳ SMALL DELAY between units to prevent burst rate limits
          if (i < unitsToProcess.length - 1) {
            setPipelineStatus('cooldown');
            console.log(`⏳ Cooling down for 7s...`);
            
            for (let sec = 7; sec > 0; sec--) {
              setCooldownRemaining(sec);
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
            setCooldownRemaining(0);
            setPipelineStatus('running');
          }
        }

        // Determine final status robustly
        const { data: latestUnits } = await supabase.from('units').select('status').eq('course_id', activeCourseId);
        
        if (latestUnits) {
          const allCompleted = latestUnits.every(u => u.status === 'generated');
          const someFailed = latestUnits.some(u => u.status === 'failed');

          let finalStatus = 'completed';
          if (someFailed && !allCompleted) {
            finalStatus = 'partial';
          } else if (someFailed && latestUnits.every(u => u.status === 'failed')) {
            finalStatus = 'failed';
          }

          setPipelineStatus(finalStatus as PipelineStatus);
          
          await supabase.from('courses').update({ generation_status: finalStatus }).eq('id', activeCourseId);
          console.log(`🏁 Factory cycle complete. Status: ${finalStatus}`);
        }

    } finally {
        setIsProcessing(false);
    }
  };

  // 3. Generate Single Unit (FREE TIER FRIENDLY)
  const generateSingleUnit = async (unit: Unit) => {
    if (isProcessing) return;
    await startFactory([unit]);
  };

  // 4. Smart Retry (Failed Only)
  const handleSmartRetry = async () => {
    const failedUnits = units.filter(u => u.status === 'failed');
    if (failedUnits.length === 0) return;
    console.log(`🔄 Smart Retry: ${failedUnits.length} failed units`);
    await startFactory(failedUnits);
  };

  // 5. Factory Reset (Nuclear Option)
  const handleFactoryReset = async () => {
    if (!window.confirm("⚠️ NUCLEAR OPTION: This will reset ALL units to 'pending' and restart from Unit 1. Existing content for ALL units will be overwritten. Proceed?")) return;
    
    setIsProcessing(true);
    try {
      console.log("☢️ Factory Reset triggered. Cleaning assembly line...");
      const { error } = await supabase
        .from('units')
        .update({ status: 'pending', content_markdown: null, quiz_json: [] })
        .eq('course_id', activeCourseId);

      if (error) throw error;

      const resetUnits = units.map(u => ({ ...u, status: 'pending' as const }));
      setUnits(resetUnits);
      setPipelineStatus('idle');
      setQuotaMessage(null);

      setIsProcessing(false);
      await startFactory(resetUnits);
    } catch (err: any) {
      console.error("❌ Reset failed:", err.message);
      setIsProcessing(false);
    }
  };

  // Derived stats
  const completedCount = units.filter(u => u.status === 'generated').length;
  const failedCount = units.filter(u => u.status === 'failed').length;
  const pendingCount = units.filter(u => u.status === 'pending').length;

  // Status Badge Component
  const StatusBadge = () => {
    switch (pipelineStatus) {
      case 'running':
        return (
          <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-brand/10 border border-brand/30">
            <Loader2 className="w-4 h-4 text-brand animate-spin" />
            <span className="text-[10px] font-black uppercase tracking-widest text-brand">
              Processing Unit {currentUnitIndex + 1}/{units.length}
            </span>
          </div>
        );
      case 'cooldown':
        return (
          <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <Timer className="w-4 h-4 text-amber-400 animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
              Cooldown: {cooldownRemaining}s
            </span>
          </div>
        );
      case 'paused_quota':
        return (
          <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-rose-500/10 border border-rose-500/30">
            <PauseCircle className="w-4 h-4 text-rose-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-400">
              Paused — Quota Limit
            </span>
          </div>
        );
      case 'completed':
        return (
          <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
              All Units Complete
            </span>
          </div>
        );
      case 'partial':
        return (
          <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-amber-500/10 border border-amber-500/30">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
              Partial — {failedCount} Failed
            </span>
          </div>
        );
      default:
        return null;
    }
  };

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
      {/* QUOTA WARNING BANNER */}
      {quotaMessage && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 flex items-center gap-4">
          <PauseCircle className="w-6 h-6 text-rose-400 shrink-0" />
          <div>
            <p className="text-sm font-bold text-rose-400">⚠️ AI Quota Limit Reached</p>
            <p className="text-xs text-rose-400/70 mt-1">{quotaMessage}</p>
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
            Generating high-fidelity content unit-by-unit with 7s cooldown for free-tier safety.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-4 flex-wrap">
          {isProcessing ? (
            <StatusBadge />
          ) : (
            <>
              {pendingCount === units.length ? (
                <button 
                  disabled={units.length === 0}
                  onClick={() => startFactory()}
                  className={`px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs flex items-center gap-2 transition-all shadow-lg
                    ${units.length > 0 
                      ? 'bg-brand text-white shadow-brand/20 hover:scale-105 active:scale-95' 
                      : 'bg-white/5 text-gray-600 cursor-not-allowed'}
                  `}
                >
                  <Play className="w-4 h-4 fill-current" />
                  Power Up Factory
                </button>
              ) : (
                <div className="flex items-center gap-3">
                  <button 
                    onClick={handleSmartRetry}
                    disabled={failedCount === 0}
                    className={`px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 transition-all
                      ${failedCount > 0
                        ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20 hover:scale-105'
                        : 'bg-white/5 text-gray-500 cursor-not-allowed opacity-40'}
                    `}
                  >
                    <RefreshCcw className="w-3.5 h-3.5" />
                    Retry Failed ({failedCount})
                  </button>

                  <button 
                    onClick={handleFactoryReset}
                    className="px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] flex items-center gap-2 bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500 hover:text-white transition-all shadow-lg shadow-rose-500/5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Restart Fresh
                  </button>
                </div>
              )}

              {/* Real Status Badge (idle shows nothing, others show badge) */}
              {pipelineStatus !== 'idle' && <StatusBadge />}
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
                     'Awaiting Factory Power-up'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Generate This Unit Only button */}
                {(unit.status === 'pending' || unit.status === 'failed') && !isProcessing && (
                  <button
                    onClick={() => generateSingleUnit(unit)}
                    className="px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest bg-white/5 border border-white/10 text-gray-400 hover:text-brand hover:border-brand/30 hover:bg-brand/5 transition-all flex items-center gap-1.5"
                  >
                    <Zap className="w-3 h-3" />
                    Generate
                  </button>
                )}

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
         {!isProcessing && completedCount > 0 && (
           <button
             onClick={() => onReview?.(activeCourseId)}
             className="px-10 py-5 bg-gradient-to-r from-brand to-emerald-500 text-white rounded-[2rem] font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-xl shadow-brand/20 flex items-center gap-3 group"
           >
             <CheckCircle2 className="w-5 h-5" />
             Review & Publish Blueprint
             <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
           </button>
         )}

         <div className="flex items-center justify-center gap-8">
            {[
              { label: 'Completed', val: `${completedCount}/${units.length}` },
              { label: 'Failed', val: String(failedCount) },
              { label: 'Cooldown', val: `7s` },
              { label: 'Pipeline', val: 'Sequential' }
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
