import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useContentPipeline } from '../../hooks/useContentPipeline';
import { 
  Upload, CheckCircle2, AlertTriangle, 
  Sparkles, LayoutDashboard, Database, 
  Video, Book, Trash2, Edit3, Plus, Search,
  ExternalLink, ArrowRight
} from 'lucide-react';
import { UniversalVideoPlayer } from '../../components/shared/UniversalVideoPlayer';

type AdminSection = 'dashboard' | 'pipeline' | 'courses' | 'subjects' | 'stories';

export const AdminView: React.FC = () => {
  const { state, processFile, processContent, reset } = useContentPipeline();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // UI State
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  const [activePipelineTab, setActivePipelineTab] = useState<'upload' | 'paste'>('upload');
  
  // Data State
  const [courses, setCourses] = useState<any[]>([]);
  const [stories, setStories] = useState<any[]>([]);
  
  // Pipeline settings
  const [newCourseSubject, setNewCourseSubject] = useState('');
  const [newCourseDomain, setNewCourseDomain] = useState('school');
  const [dragOver, setDragOver] = useState(false);
  const [pasteText, setPasteText] = useState('');

  // Course Editor State
  const [editingCourse, setEditingCourse] = useState<any | null>(null);

  // Story Editor State


  useEffect(() => {
    fetchData();
  }, [activeSection]);

  const fetchData = async () => {
    try {
      if (activeSection === 'dashboard' || activeSection === 'courses') {
        const { data } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
        setCourses(data || []);
      }
      if (activeSection === 'subjects') {
        await supabase.from('subjects').select('*').order('name');
        // If subjects management is re-added, set state here
      }
      if (activeSection === 'stories') {
        const { data } = await supabase.from('stories').select('*').order('created_at', { ascending: false });
        setStories(data || []);
      }
    } catch (err) {
      console.error('Fetch error:', err);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (!window.confirm('Are you sure? This will remove all associated questions and study data.')) return;
    const { error } = await supabase.from('courses').delete().eq('id', id);
    if (!error) setCourses(courses.filter(c => c.id !== id));
  };

  const handleUpdateCourseVideo = async (courseId: string, moduleIndex: number, videoUrl: string) => {
    const course = courses.find(c => c.id === courseId);
    if (!course) return;

    const newModules = [...(course.content.modules || [])];
    newModules[moduleIndex] = { ...newModules[moduleIndex], video_url: videoUrl };
    
    const { error } = await supabase
      .from('courses')
      .update({ content: { ...course.content, modules: newModules } })
      .eq('id', courseId);
    
    if (!error) {
      setCourses(courses.map(c => c.id === courseId ? { ...c, content: { ...c.content, modules: newModules } } : c));
      alert('Video updated successfully!');
    }
  };

  const domainLabel = newCourseDomain.charAt(0).toUpperCase() + newCourseDomain.slice(1);

  const isProcessing = !['idle', 'done', 'error'].includes(state.status);

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in pb-32">
      {/* ── COMMAND CENTER HEADER ── */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 pb-6 border-b border-white/5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-[10px] font-black uppercase tracking-widest text-red-400 mb-4">
            🔒 Super Admin Command Center
          </div>
          <h1 className="text-4xl font-black text-white tracking-tighter">Command Center</h1>
          <p className="text-gray-500 mt-1 text-sm">Manage courses, videos, story books, and the AI pipeline.</p>
        </div>

        {/* Global Nav */}
        <div className="flex bg-[#0A0A0A] border border-white/10 rounded-2xl p-1 shadow-inner overflow-x-auto scrollbar-hide">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Overview' },
            { id: 'pipeline', icon: Sparkles, label: 'AI Creator' },
            { id: 'courses', icon: Database, label: 'Catalog' },
            { id: 'stories', icon: Book, label: 'Stories' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as AdminSection)}
              className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 whitespace-nowrap ${
                activeSection === tab.id 
                  ? 'bg-brand text-white shadow-[0_0_20px_rgba(var(--brand-rgb),0.3)]' 
                  : 'text-gray-500 hover:text-white hover:bg-white/5'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── DASHBOARD OVERVIEW ── */}
      {activeSection === 'dashboard' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="glass-card rounded-[2rem] p-8 border border-white/10 bg-white/[0.02] flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Live Catalog</p>
              <h3 className="text-4xl font-black text-white">{courses.length}</h3>
              <p className="text-xs text-brand font-bold mt-2">Courses & Subjects Published</p>
            </div>
            <div className="mt-8 pt-6 border-t border-white/5">
              <button 
                onClick={() => setActiveSection('courses')}
                className="text-xs font-black text-white/50 hover:text-white flex items-center gap-2 transition-colors uppercase tracking-widest"
              >
                Manage All <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="glass-card rounded-[2rem] p-8 border border-white/10 bg-white/[0.02] flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Video Lessons</p>
              <h3 className="text-4xl font-black text-white">
                {courses.reduce((acc, c) => acc + (c.content.modules?.filter((m: any) => m.video_url)?.length || 0), 0)}
              </h3>
              <p className="text-xs text-amber-400 font-bold mt-2">Active Video Modules</p>
            </div>
            <div className="mt-8 pt-6 border-t border-white/5 text-xs text-gray-600 font-medium italic">
              Courses can now contain YouTube & direct links
            </div>
          </div>

          <div className="glass-card rounded-[2rem] p-8 border border-white/10 bg-white/[0.02] flex flex-col justify-between">
            <div>
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Total Stories</p>
              <h3 className="text-4xl font-black text-white">{stories.length}</h3>
              <p className="text-xs text-purple-400 font-bold mt-2">Tech Philosophy Narratives</p>
            </div>
            <div className="mt-8 pt-6 border-t border-white/5">
              <button 
                onClick={() => setActiveSection('stories')}
                className="text-xs font-black text-white/50 hover:text-white flex items-center gap-2 transition-colors uppercase tracking-widest"
              >
                Go to Writer Studio <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── AI PIPELINE (Course Creator) ── */}
      {activeSection === 'pipeline' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex gap-2">
            {[
              { id: 'upload', label: '📄 Upload File', desc: 'PDF / DOC / TXT' },
              { id: 'paste', label: '📋 Paste Content', desc: 'Copy-paste text' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActivePipelineTab(tab.id as 'upload' | 'paste'); reset(); }}
                className={`flex-1 p-4 rounded-2xl border transition-all text-left ${
                  activePipelineTab === tab.id
                    ? 'border-brand/40 bg-brand/5'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/20'
                }`}
              >
                <p className="text-sm font-black text-white">{tab.label}</p>
                <p className="text-[10px] text-gray-500 mt-0.5">{tab.desc}</p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Subject Name *</label>
              <input
                type="text"
                value={newCourseSubject}
                onChange={(e) => setNewCourseSubject(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand transition-colors"
                placeholder="e.g. Quantum Mechanics, Data Structures"
                disabled={isProcessing}
              />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Education Domain</label>
              <select
                value={newCourseDomain}
                onChange={(e) => setNewCourseDomain(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand transition-colors appearance-none"
                disabled={isProcessing}
              >
                <option value="school">School</option>
                <option value="intermediate">Intermediate</option>
                <option value="college">College</option>
                <option value="professional">Professional</option>
              </select>
            </div>
          </div>

          {activePipelineTab === 'upload' ? (
            <div
              className={`relative rounded-[2rem] border-2 border-dashed p-12 text-center transition-all cursor-pointer ${
                dragOver ? 'border-brand bg-brand/5 scale-[1.01]' : 'border-white/10 bg-white/[0.02]'
              }`}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const file = e.dataTransfer.files?.[0];
                if (file) processFile(file, newCourseSubject, newCourseDomain, domainLabel);
              }}
              onClick={() => !isProcessing && fileInputRef.current?.click()}
            >
              <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file, newCourseSubject, newCourseDomain, domainLabel);
              }} />
              <div className="space-y-4">
                <Upload className="mx-auto w-12 h-12 text-gray-600" />
                <p className="text-lg font-black text-white">{isProcessing ? state.progress : 'Drag & drop study material'}</p>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest">Supports PDF, DOC, TXT</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                className="w-full h-64 bg-black/50 border border-white/10 rounded-xl p-4 text-sm text-white font-mono"
                placeholder="Paste the raw text content here..."
              />
              <button 
                onClick={() => processContent(pasteText, newCourseSubject, newCourseDomain, domainLabel)}
                className="w-full bg-brand py-4 rounded-xl font-black text-white shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                Process with AI
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── COURSE CATALOG (Management) ── */}
      {activeSection === 'courses' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
             <h2 className="text-xl font-black text-white">Published Catalog</h2>
             <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                <input type="text" placeholder="Search courses..." className="bg-white/5 border border-white/10 rounded-xl px-10 py-2 text-xs text-white focus:outline-none focus:border-brand w-64" />
             </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {courses.map((course) => (
              <div key={course.id} className="glass-card rounded-3xl border border-white/10 bg-white/[0.02] p-6 hover:bg-white/[0.04] transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center text-2xl">
                      📚
                    </div>
                    <div>
                      <h4 className="font-black text-white text-lg leading-none mb-2">{course.title}</h4>
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 text-gray-400">
                          {course.subject}
                        </span>
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-brand/10 text-brand">
                          {course.content.modules?.length || 0} Modules
                        </span>
                        <span className="text-[9px] font-bold text-gray-500 italic">
                          {new Date(course.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => setEditingCourse(editingCourse?.id === course.id ? null : course)}
                      className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex items-center gap-2"
                    >
                      <Video className="w-3 h-3" /> {editingCourse?.id === course.id ? 'Close Editor' : 'Manage Videos'}
                    </button>
                    <button 
                      onClick={() => handleDeleteCourse(course.id)}
                      className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Course Video Editor */}
                {editingCourse?.id === course.id && (
                  <div className="mt-8 pt-8 border-t border-white/5 animate-in slide-in-from-top-4">
                    <h5 className="text-xs font-black uppercase tracking-widest text-brand mb-6 flex items-center gap-2">
                       <Video className="w-3.5 h-3.5" /> Module Video Management
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {course.content.modules?.map((mod: any, idx: number) => (
                        <div key={idx} className="bg-black/40 border border-white/5 rounded-2xl p-5 space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                               <p className="text-[10px] font-black text-gray-500">Module {idx + 1}</p>
                               <p className="font-bold text-white text-sm">{mod.title}</p>
                            </div>
                            {mod.video_url && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                          </div>
                          
                          <div className="relative group">
                             <input 
                               type="text" 
                               defaultValue={mod.video_url || ''}
                               onBlur={(e) => {
                                 const val = e.target.value.trim();
                                 if (val !== mod.video_url) handleUpdateCourseVideo(course.id, idx, val);
                               }}
                               placeholder="YouTube or direct .mp4 URL"
                               className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-brand transition-all pr-12"
                             />
                             <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                               <ExternalLink className="w-3.5 h-3.5" />
                             </div>
                          </div>

                          {mod.video_url && (
                             <div className="mt-4 scale-[0.85] origin-top">
                                <UniversalVideoPlayer url={mod.video_url} title="Preview" className="w-full" />
                             </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── STORIES (Studio) ── */}
      {activeSection === 'stories' && (
        <div className="space-y-6">
           <div className="flex justify-between items-center">
             <h2 className="text-xl font-black text-white">Story Books Studio</h2>
             <button className="px-5 py-2.5 rounded-xl bg-brand text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shadow-lg">
                <Plus className="w-3.5 h-3.5" /> New Story Book
             </button>
           </div>
           
           <div className="bg-blue-500/10 border border-blue-500/20 rounded-2xl p-6 flex items-center gap-4">
              <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400">
                 <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                 <p className="text-xs font-black text-white uppercase tracking-widest">Database Sync Active</p>
                 <p className="text-[10px] text-blue-400">The Story Books view is now live and wired to the Supabase backend.</p>
              </div>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {stories.map(story => (
                 <div key={story.id} className="glass-card rounded-[2rem] border border-white/10 bg-white/[0.02] overflow-hidden group">
                    <div className="h-32 bg-brand/20 relative">
                       <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                       <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                          <span className="text-3xl">{story.emoji || '📖'}</span>
                          <div className="flex gap-2">
                             <button className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-all"><Edit3 className="w-3.5 h-3.5 text-white" /></button>
                             <button className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/40 transition-all"><Trash2 className="w-3.5 h-3.5 text-red-400" /></button>
                          </div>
                       </div>
                    </div>
                    <div className="p-6">
                       <span className="text-[9px] font-black text-brand uppercase tracking-widest">{story.genre}</span>
                       <h4 className="text-lg font-black text-white mt-1 mb-2 line-clamp-1">{story.title}</h4>
                       <p className="text-xs text-gray-500 line-clamp-3 leading-relaxed">{story.preview || story.content.substring(0, 100)}</p>
                    </div>
                 </div>
              ))}
           </div>
        </div>
      )}
    </div>
  );
};
