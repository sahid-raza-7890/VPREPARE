import React, { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { supabase } from '../../lib/supabase';
import { 
  CheckCircle2, AlertTriangle, ArrowLeft, 
  Rocket, BookOpen, Layers, Zap, Loader2
} from 'lucide-react';

interface Unit {
  id: string;
  unit_number: number;
  title: string;
  status: 'pending' | 'generating' | 'generated' | 'failed';
  content_markdown: string;
  quiz_json: any[];
}

interface ReviewStudioProps {
  activeCourseId: string;
  onBack: () => void;
  onPublished: () => void;
}

export const ReviewStudio: React.FC<ReviewStudioProps> = ({ activeCourseId, onBack, onPublished }) => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<Unit | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [selectedTier, setSelectedTier] = useState<'school' | 'intermediate' | 'college'>('school');

  useEffect(() => {
    const fetchUnits = async () => {
      // ✅ MISSION 1: Strict Guard Clause
      if (!activeCourseId) {
        console.warn("⚠️ ReviewStudio: Attempted fetch with missing courseId");
        setIsLoading(false);
        return;
      }

      const apiUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:8080'
        : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
      
      try {
        const { data: { session } } = await supabase.auth.getSession();

        const res = await fetch(`${apiUrl}/api/units?course_id=${activeCourseId}`, {
          headers: { 'Authorization': `Bearer ${session?.access_token}` }
        });
        
        const data = await res.json();
        if (!Array.isArray(data)) {
            console.error("❌ ReviewStudio: Expected array but got:", data);
            setUnits([]); 
            return;
        }

        setUnits(data);
        if (data.length > 0) setSelectedUnit(data[0]);
      } catch (err: any) {
        console.error('Failed to fetch units for review:', err);
        setError(err.message || 'Failed to fetch units');
        // Fallback: Direct DB fetch if API fails
        const { data, error: dbError } = await supabase.from('units').select('*').eq('course_id', activeCourseId).order('unit_number');
        if (!dbError && data) {
          setError(null);
          setUnits(data);
          if (data.length > 0) setSelectedUnit(data[0]);
        } else if (dbError) {
          setError(dbError.message);
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchUnits();

    // ✅ MISSION: REAL-TIME SYNC FOR AI GENERATION
    // Listen for status changes (pending -> generating -> generated)
    const channel = supabase.channel(`review_studio_${activeCourseId}`)
      .on(
        'postgres_changes',
        { 
          event: '*', 
          schema: 'public', 
          table: 'units', 
          filter: `course_id=eq.${activeCourseId}` 
        },
        () => {
          console.log("⚡ Real-time update: Units changed, refetching...");
          fetchUnits();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeCourseId, retryCount]);

  const publishCourse = async () => {
    if (isPublishing) return;
    setIsPublishing(true);

    const apiUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:8080'
        : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
    
    const { data: { session } } = await supabase.auth.getSession();

    try {
      const res = await fetch(`${apiUrl}/api/courses/${activeCourseId}/publish`, {
        method: "PUT",
        headers: { 
          'Authorization': `Bearer ${session?.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ tier: selectedTier })
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || 'Publishing failed');
        return;
      }

      onPublished();
    } catch (err) {
      alert('Failed to connect to publishing gate.');
    } finally {
      setIsPublishing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] animate-in fade-in duration-500">
        <Loader2 className="w-10 h-10 text-brand animate-spin mb-6" />
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 mb-8">Entering Review Studio...</p>
        
        {/* Step 10: Fail-safe button if loading hangs */}
        <div className="animate-in fade-in slide-in-from-bottom-4 delay-1000 duration-1000">
          <button 
            onClick={() => setRetryCount(prev => prev + 1)}
            className="px-6 py-3 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-white hover:bg-white/10 transition-all"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (error || (units.length === 0 && !isLoading)) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center px-6">
        <div className="w-20 h-20 rounded-3xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mb-8">
           <AlertTriangle className="w-10 h-10 text-rose-500" />
        </div>
        <h2 className="text-2xl font-black text-white tracking-tighter mb-4">Connection Stalled</h2>
        <p className="text-gray-500 text-sm max-w-md leading-relaxed mb-10">
          {error || "We couldn't retrieve the unit data for this course. This usually happens due to a temporary authentication lock or network hiccup."}
        </p>
        <div className="flex gap-4">
          <button onClick={onBack} className="px-8 py-4 rounded-2xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-all">Go Back</button>
          <button onClick={() => setRetryCount(prev => prev + 1)} className="px-8 py-4 rounded-2xl bg-brand text-white text-xs font-black uppercase tracking-widest shadow-lg shadow-brand/20 hover:scale-105 transition-all">Try Again</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full animate-fade-in">
      {/* TOP NAV BAR */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8 pb-6 border-b border-white/5 gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-3 rounded-2xl bg-white/5 border border-white/10 text-gray-400 hover:text-white transition-all"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
             <div className="flex items-center gap-2 mb-0.5">
                <Layers className="w-4 h-4 text-brand" />
                <h2 className="text-xl font-black text-white tracking-tighter uppercase">Verification Desk</h2>
             </div>
             <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Final Human-in-the-Loop Validation</p>
          </div>
        </div>

        {Array.isArray(units) && units.length > 0 && units.every(u => u.status === 'generated') && (
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            <div className="relative w-full sm:w-48">
              <select
                value={selectedTier}
                onChange={(e) => setSelectedTier(e.target.value as any)}
                className="w-full h-[52px] bg-white/5 border border-white/10 rounded-2xl px-5 text-xs font-black text-white uppercase tracking-widest focus:outline-none focus:border-brand transition-all appearance-none cursor-pointer"
              >
                <option value="school" className="bg-[#0A0A0A]">School Section</option>
                <option value="intermediate" className="bg-[#0A0A0A]">Intermediate Section</option>
                <option value="college" className="bg-[#0A0A0A]">College Section</option>
              </select>
              <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none">
                <Zap className="w-3.5 h-3.5 text-brand" />
              </div>
            </div>

            <button
              onClick={publishCourse}
              disabled={isPublishing}
              className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-brand to-cyan-500 rounded-2xl font-black text-white text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-lg shadow-brand/20"
            >
              {isPublishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Rocket className="w-4 h-4" />}
              Approve & Publish Live
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-col lg:flex-row flex-1 gap-8 min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: UNITS */}
        <div className="w-full lg:w-80 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-y-auto pb-4 lg:pb-0 lg:pr-2 scrollbar-hide lg:scrollbar-thin lg:scrollbar-thumb-gray-700 shrink-0 max-h-[calc(100vh-250px)]">
          <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest px-4 mb-2">Syllabus Architecture</p>
          {Array.isArray(units) && units.length > 0 ? (
            units.map(unit => (
              <button
                key={unit.id}
                onClick={() => setSelectedUnit(unit)}
                className={`group relative p-5 rounded-3xl border transition-all text-left overflow-hidden min-w-[240px] lg:min-w-0
                  ${selectedUnit?.id === unit.id 
                    ? 'border-brand/40 bg-brand/10' 
                    : 'border-white/5 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'}
                `}
              >
                {selectedUnit?.id === unit.id && (
                  <div className="absolute top-0 left-0 w-1 h-full bg-brand" />
                )}
                
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[10px] font-black uppercase tracking-widest ${selectedUnit?.id === unit.id ? 'text-brand' : 'text-gray-600'}`}>
                    Unit {unit.unit_number}
                  </span>
                  {unit.status === 'generated' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500" />
                  )}
                </div>
                <h3 className={`text-sm font-bold uppercase tracking-tight leading-tight ${selectedUnit?.id === unit.id ? 'text-white' : 'text-gray-400 group-hover:text-white'}`}>
                  {unit.title}
                </h3>
              </button>
            ))
          ) : (
            <div className="p-8 text-center glass-card rounded-3xl border border-white/5 bg-white/[0.02]">
               <AlertTriangle className="w-5 h-5 text-gray-600 mx-auto mb-2" />
               <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">No units found</p>
            </div>
          )}
        </div>

        {/* MAIN PANEL: CONTENT PREVIEW */}
        <div className="flex-1 flex flex-col min-h-0 glass-card rounded-[2.5rem] border border-white/10 bg-white/[0.01] overflow-hidden">
          {/* CONTENT HEADER */}
          <div className="p-8 border-b border-white/5 flex flex-col md:flex-row md:items-start justify-between bg-white/[0.01] gap-6">
             <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand font-black shrink-0 mt-1">
                   {selectedUnit?.unit_number}
                </div>
                <h3 className="text-xl lg:text-2xl font-black text-white tracking-tighter leading-tight">{selectedUnit?.title}</h3>
             </div>
             <div className="flex flex-col items-end shrink-0">
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Status</p>
                <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                   <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Verified AI Output</p>
                </div>
             </div>
          </div>

          {/* SCROLLABLE VIEWPORT */}
          <div className="flex-1 min-h-0 overflow-y-auto p-6 lg:p-12 scrollbar-hide">
            <div className="max-w-4xl mx-auto space-y-12">
              {/* MARKDOWN CONTENT */}
              <section className="animate-fade-in">
                <div className="flex items-center gap-3 mb-8">
                   <BookOpen className="w-4 h-4 text-brand" />
                   <span className="text-[10px] font-black text-brand uppercase tracking-[0.3em]">Knowledge Base</span>
                </div>
                <div className="prose prose-invert prose-brand max-w-none prose-p:text-gray-400 prose-headings:font-black prose-headings:tracking-tighter prose-headings:italic prose-pre:bg-black/50 prose-pre:border prose-pre:border-white/10 prose-pre:rounded-2xl">
                  <ReactMarkdown>
                    {typeof selectedUnit?.content_markdown === 'string' 
                      ? selectedUnit.content_markdown 
                      : (selectedUnit?.content_markdown ? "⚠️ Content corrupted" : "_No content generated for this unit._")}
                  </ReactMarkdown>
                </div>
              </section>

              <hr className="border-white/5" />

              {/* QUIZ PREVIEW */}
              <section className="animate-fade-in animation-delay-200">
                <div className="flex items-center gap-3 mb-8">
                   <Zap className="w-4 h-4 text-amber-400" />
                   <span className="text-[10px] font-black text-amber-400 uppercase tracking-[0.3em]">Assessment Matrix</span>
                </div>
                <div className="grid grid-cols-1 gap-6">
                  {selectedUnit?.quiz_json?.map((q, i) => (
                    <div key={i} className="p-8 rounded-3xl bg-white/[0.03] border border-white/5 hover:border-white/10 transition-all">
                      <div className="flex gap-4">
                        <span className="text-xs font-black text-gray-600">Q{i + 1}</span>
                        <div className="flex-1">
                          <p className="text-lg font-bold text-white mb-6 italic leading-snug">{q.question}</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {q.options.map((opt: string, idx: number) => (
                              <div
                                key={idx}
                                className={`p-4 rounded-xl text-xs font-bold transition-all border
                                  ${opt === q.correct_answer 
                                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" 
                                    : "bg-white/5 border-white/5 text-gray-500"}
                                `}
                              >
                                <span className="mr-2 opacity-40">{String.fromCharCode(65 + idx)}.</span> {opt}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  {(!selectedUnit?.quiz_json || selectedUnit.quiz_json.length === 0) && (
                    <p className="text-xs text-gray-600 italic">No quiz questions found for this unit.</p>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
