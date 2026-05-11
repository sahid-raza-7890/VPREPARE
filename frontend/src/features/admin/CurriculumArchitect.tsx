import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, Sparkles, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Syllabus {
  course_title: string;
  difficulty_level: string;
  modules: any[];
}

export function CurriculumArchitect({ onGenerateContent }: { onGenerateContent?: (courseId: string) => void }) {
  const [mode, setMode] = useState<'upload' | 'text'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [status, setStatus] = useState<'idle' | 'uploading' | 'extracting' | 'success' | 'error'>('idle');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractedSyllabus, setExtractedSyllabus] = useState<Syllabus | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [sourceFilePath, setSourceFilePath] = useState<string>('');
  const [savedCourseId, setSavedCourseId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [generatingTopics, setGeneratingTopics] = useState<Record<string, 'loading' | 'done' | 'error'>>({});

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleExtract = async () => {
    if (mode === 'upload' && !file) return;
    if (mode === 'text' && !rawText.trim()) return;

    setIsLoading(true);
    setStatus(mode === 'upload' ? 'uploading' : 'extracting');
    setError(null);

    console.log(`🚀 [CHECKPOINT 0] Starting extraction in ${mode} mode...`);

    try {
      const apiUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
        ? 'http://localhost:8080' 
        : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
      
      console.log(`🔍 [CHECKPOINT 1] Requesting Supabase Session...`);
      const { data: { session } } = await supabase.auth.getSession();
      console.log(`✅ [CHECKPOINT 2] Session secured. Target API: ${apiUrl}/api/curriculum/extract`);

      let response;
      if (mode === 'upload') {
        const formData = new FormData();
        formData.append('document', file!);
        formData.append('subject', subject);

        setStatus('extracting');
        console.log(`📡 [CHECKPOINT 3] Sending POST (FormData) request to backend...`);
        response = await fetch(`${apiUrl}/api/curriculum/extract`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session?.access_token}`
          },
          body: formData
        });
      } else {
        console.log(`📡 [CHECKPOINT 3] Sending POST (JSON) request to backend...`);
        response = await fetch(`${apiUrl}/api/curriculum/extract`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`
          },
          body: JSON.stringify({
            rawText,
            subject
          })
        });
      }

      console.log(`📥 [CHECKPOINT 4] Backend Responded! HTTP Status: ${response.status}`);
      
      const data = await response.json();
      console.log(`🧩 [CHECKPOINT 5] JSON Parsed successfully:`, data);

      if (!response.ok) {
        throw new Error(data.error || `Server Error (${response.status})`);
      }

      setExtractedSyllabus(data.syllabus);
      setExtractedText(data.fullText || (mode === 'text' ? rawText : '')); 
      setSourceFilePath(data.source_file_path || '');
      setStatus('success');
      
    } catch (err: any) {
      console.error("❌ [FATAL ERROR] Extraction failed:", err);
      setError(err.message || 'Something went wrong during extraction.');
      setStatus('error');
    } finally {
      setIsLoading(false); 
      console.log(`🏁 [CHECKPOINT 6] Process terminated. Loader killed.`);
    }
  };

  const handleGenerateLesson = async (moduleIdx: number, topic: any) => {
    if (!savedCourseId) return;
    
    const topicKey = `${moduleIdx}-${topic.topic_title}`;
    setGeneratingTopics(prev => ({ ...prev, [topicKey]: 'loading' }));

    try {
      const apiUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
        ? 'http://localhost:8080'
        : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(`${apiUrl}/api/lesson/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`
        },
        body: JSON.stringify({
          course_id: savedCourseId,
          module_id: String(moduleIdx + 1),
          topic_title: topic.topic_title,
          extraction_instruction: topic.content_extraction_instruction,
          source_text_chunk: `Page Range: ${topic.source_page_range}. Context: ${topic.learning_objective}` 
        })
      });

      if (!response.ok) throw new Error('Generation failed');
      
      setGeneratingTopics(prev => ({ ...prev, [topicKey]: 'done' }));
    } catch (err) {
      console.error(err);
      setGeneratingTopics(prev => ({ ...prev, [topicKey]: 'error' }));
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-white">Curriculum Architect <span className="text-cyan-400">v1.2</span></h2>
          <p className="text-gray-400 mt-1">Convert raw documents or text into structured courses via Gemini 1.5 Flash.</p>
        </div>
        <div className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-[10px] uppercase tracking-widest font-black text-cyan-400 animate-pulse">
          AI Engine Ready
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* LEFT: INPUT PANEL */}
        <div className="lg:col-span-1 space-y-6">
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-md p-6">
            <div className="flex items-center justify-between mb-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-gray-500">Input Mode</label>
              <div className="flex bg-black/40 p-1 rounded-lg border border-white/5">
                <button 
                  onClick={() => setMode('upload')}
                  className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-tighter transition-all ${mode === 'upload' ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'text-gray-500 hover:text-white'}`}
                >
                  Upload
                </button>
                <button 
                  onClick={() => setMode('text')}
                  className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-tighter transition-all ${mode === 'text' ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'text-gray-500 hover:text-white'}`}
                >
                  Paste Text
                </button>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-gray-400 block mb-2">Subject Category</label>
                <input 
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-500/50 transition-colors"
                  placeholder="e.g. Advanced Quantum Mechanics"
                />
              </div>

              {mode === 'upload' ? (
                <div 
                  className={`relative group rounded-2xl border-2 border-dashed transition-all p-8 flex flex-col items-center justify-center text-center cursor-pointer
                    ${file ? 'border-cyan-500/50 bg-cyan-500/5' : 'border-white/10 hover:border-white/20 bg-white/[0.01]'}
                  `}
                >
                  <input 
                    type="file" 
                    onChange={handleFileChange}
                    accept=".pdf,image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className={`p-3 rounded-xl mb-4 transition-transform group-hover:scale-110 ${file ? 'bg-cyan-500/20 text-cyan-400' : 'bg-white/5 text-gray-500'}`}>
                    {file ? <CheckCircle2 className="w-8 h-8" /> : <Upload className="w-8 h-8" />}
                  </div>
                  <p className="text-sm font-bold text-white mb-1">
                    {file ? file.name : 'Drop Syllabus PDF'}
                  </p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider">
                    {file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : 'PDF or Image (Max 20MB)'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs text-gray-400 block">Raw Syllabus Text</label>
                  <textarea 
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="Paste the course outline, modules, and topics here..."
                    className="w-full h-48 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs text-white focus:outline-none focus:border-cyan-500/50 transition-colors resize-none scrollbar-hide"
                  />
                </div>
              )}

              {!isLoading ? (
                <button
                  disabled={(mode === 'upload' && !file) || (mode === 'text' && !rawText.trim())}
                  onClick={handleExtract}
                  className={`w-full h-14 rounded-2xl font-black uppercase tracking-widest text-xs transition-all flex items-center justify-center gap-2
                    ${((mode === 'upload' && file) || (mode === 'text' && rawText.trim())) ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-lg shadow-cyan-500/20 hover:scale-[1.02] active:scale-[0.98]' : 'bg-white/5 text-gray-500 cursor-not-allowed'}
                  `}
                >
                  <Sparkles className="w-4 h-4" />
                  Run Extraction
                </button>
              ) : (
                <div className="w-full h-14 rounded-2xl bg-white/5 flex items-center justify-center gap-3">
                  <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
                    {status === 'uploading' ? 'Uploading Stage...' : 'AI Extracting...'}
                  </span>
                </div>
              )}

              {error && (
                <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 flex gap-3 text-rose-400 animate-shake">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <p className="text-xs font-medium leading-relaxed">{error}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: PREVIEW PANEL */}
        <div className="lg:col-span-2 sticky top-8">
          <AnimatePresence mode="wait">
            {!extractedSyllabus ? (
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="h-full min-h-[400px] rounded-3xl border border-white/10 bg-white/[0.02] flex flex-col items-center justify-center text-center p-12"
              >
                <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-gray-600 mb-6 italic font-serif">
                  A
                </div>
                <h3 className="text-xl font-bold text-gray-500">Awaiting Blueprint</h3>
                <p className="text-sm text-gray-600 mt-2 max-w-sm">
                  {mode === 'upload' ? 'Upload a document' : 'Paste your syllabus text'} to see the AI-generated curriculum structure here.
                </p>
              </motion.div>
            ) : (
              <motion.div 
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                <div className="rounded-3xl border border-cyan-500/20 bg-cyan-500/[0.02] p-8">
                  <div className="flex items-center gap-4 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center text-cyan-400">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">Extracted Blueprint</p>
                      <h3 className="text-2xl font-black text-white">{extractedSyllabus.course_title}</h3>
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                       <span className="px-3 py-1 bg-white/5 rounded-lg border border-white/10 text-xs text-gray-400 font-bold">
                        {extractedSyllabus.difficulty_level}
                       </span>
                    </div>
                  </div>

                  {/* SCROLLABLE BLUEPRINT AREA */}
                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar bg-black/20 rounded-2xl p-4 border border-white/5">
                    {extractedSyllabus.modules?.map((module: any, idx: number) => (
                      <div key={idx} className="rounded-2xl border border-white/5 bg-white/[0.03] p-5 hover:bg-white/[0.05] transition-colors group">
                        <div className="flex items-center gap-3 mb-2">
                          <span className="w-6 h-6 rounded-md bg-white/10 flex items-center justify-center text-[10px] font-black text-white">
                            {module.module_number}
                          </span>
                          <h4 className="font-bold text-white group-hover:text-cyan-400 transition-colors uppercase tracking-tight">
                            {module.module_title}
                          </h4>
                        </div>
                        <p className="text-xs text-gray-500 mb-4 line-clamp-2">{module.module_summary}</p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {module.topics?.map((topic: any, tIdx: number) => (
                             <div key={tIdx} className="px-3 py-2 rounded-lg bg-black/20 flex items-center justify-between border border-transparent hover:border-cyan-500/30 transition-all">
                               <div className="flex items-center gap-2 overflow-hidden">
                                 <span className="text-[10px] font-black text-gray-600 shrink-0">{topic.topic_number}</span>
                                 <span className="text-[10px] font-medium text-gray-300 truncate">{topic.topic_title}</span>
                               </div>
                               <div className="flex items-center gap-2">
                                  <span className={`text-[8px] font-black px-1.5 py-0.5 rounded border ${
                                    topic.lai_dimension === 'E' ? 'border-emerald-500/30 text-emerald-400' :
                                    topic.lai_dimension === 'Q' ? 'border-amber-500/30 text-amber-400' :
                                    topic.lai_dimension === 'C' ? 'border-blue-500/30 text-blue-400' :
                                    'border-purple-500/30 text-purple-400'
                                  }`}>
                                    {topic.lai_dimension}
                                  </span>
                                  <div className="flex items-center gap-2 ml-1">
                                      {generatingTopics[`${idx}-${topic.topic_title}`] === 'loading' ? (
                                        <Loader2 className="w-3 h-3 text-cyan-400 animate-spin" />
                                      ) : generatingTopics[`${idx}-${topic.topic_title}`] === 'done' ? (
                                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                      ) : (
                                        <button 
                                          onClick={() => handleGenerateLesson(idx, topic)}
                                          className="p-1 rounded-md hover:bg-white/10 text-gray-500 hover:text-cyan-400 transition-all"
                                          title="Generate Lesson Agent"
                                        >
                                          <Sparkles className="w-3 h-3" />
                                        </button>
                                      )}
                                  </div>
                               </div>
                             </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-8 pt-8 border-t border-white/10 flex items-center justify-between">
                     <div>
                        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-black mb-1">Pipeline Status</p>
                        <p className={`${savedCourseId ? "text-emerald-400" : "text-amber-400"} text-xs font-bold`}>
                          {savedCourseId ? '✓ Draft Saved to System' : '● Extraction Ready'}
                        </p>
                     </div>
                      <button
                        onClick={async () => {
                          if (!extractedSyllabus) return;
                          
                          setIsSaving(true);
                          console.log("🚀 Powering up Factory Ignition...");

                          try {
                            const apiUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
                              ? 'http://localhost:8080'
                              : (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
                            const { data: { session } } = await supabase.auth.getSession();
                            
                            let currentCourseId = savedCourseId;

                                // 1. Explicitly SAVE/INSERT the course if not yet saved
                                if (!currentCourseId) {
                                    const fallbackTitle = file?.name?.replace(/\.[^/.]+$/, "") || "Untitled Course";
                                    const finalTitle = (extractedSyllabus.course_title || fallbackTitle).trim();

                                    if (!finalTitle) {
                                        throw new Error("Course title is required to initialize the pipeline.");
                                    }

                                    console.log("📥 Creating course entry in DB...");
                                    console.log("🚀 Sending units:", extractedSyllabus.modules);
                                    const saveResponse = await fetch(`${apiUrl}/api/courses`, {
                                        method: 'POST',
                                        headers: {
                                            'Content-Type': 'application/json',
                                            'Authorization': `Bearer ${session?.access_token}`
                                        },
                                        body: JSON.stringify({
                                            title: finalTitle,
                                            subject,
                                            difficulty: extractedSyllabus.difficulty_level,
                                            syllabus: extractedSyllabus,
                                            units: extractedSyllabus.modules, // ✅ CRITICAL (FIX 3)
                                            source_file_path: sourceFilePath,
                                            source_material: extractedText 
                                        })
                                    });

                                    const saveData = await saveResponse.json();

                                    if (!saveResponse.ok) {
                                        throw new Error(saveData.error || 'Failed to save course draft');
                                    }

                                    currentCourseId = saveData.course?.id || saveData.id;
                                    setSavedCourseId(currentCourseId);
                                    console.log("🎯 Course ID locked:", currentCourseId);
                                }

                            // 2. TRIGGER REDIRECT (Old V1 route call removed)
                            console.log("✅ Course created. Redirecting to Factory...");
                            // Transition to Pipeline tab
                            onGenerateContent?.(currentCourseId!);
                          } catch (err: any) {
                            console.error('❌ Pipeline failure:', err);
                            setError(`Pipeline failure: ${err.message}`);
                          } finally {
                            setIsSaving(false);
                          }
                        }}
                        disabled={isSaving || !extractedSyllabus}
                        className={`text-xs font-black text-white px-8 py-4 rounded-2xl transition-all border border-white/10 shadow-lg flex items-center gap-3
                          ${!isSaving && extractedSyllabus 
                            ? 'bg-gradient-to-r from-purple-600 to-cyan-600 hover:scale-[1.05] active:scale-[0.95] shadow-purple-500/30' 
                            : 'bg-white/5 opacity-50 cursor-not-allowed'}
                        `}
                      >
                        {isSaving ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Ignition Active...</>
                        ) : (
                            <><Sparkles className="w-4 h-4" /> Finalize & Power Up Factory ➔</>
                        )}
                      </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
