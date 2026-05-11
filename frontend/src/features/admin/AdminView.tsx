import React, { useState, useEffect } from 'react';
import { CurriculumArchitect } from './CurriculumArchitect';
import { supabase } from '../../lib/supabase';
import { useContentPipeline } from '../../hooks/useContentPipeline';
import { 
  Sparkles, LayoutDashboard, Database, 
  Video, Book, Trash2, Edit3, Plus, Search,
  ExternalLink, ArrowRight, Cpu, CheckCircle2, AlertTriangle, Loader2
} from 'lucide-react';
import { UniversalVideoPlayer } from '../../components/shared/UniversalVideoPlayer';
import { ContentFactoryDashboard } from './ContentFactoryDashboard';
import { ReviewStudio } from './ReviewStudio';

import { AdminLockScreen } from './AdminLockScreen';
import { useUserStore } from '../../store/userStore';

type AdminSection = 'dashboard' | 'pipeline' | 'courses' | 'subjects' | 'stories' | 'architect' | 'studio' | 'drafts';

export const AdminView: React.FC = () => {
  const isAdminUnlocked = useUserStore(state => state.isAdminUnlocked);
  const { reset } = useContentPipeline();

  // UI State
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');
  
  // Data State
  const [courses, setCourses] = useState<any[]>([]);
  const [stories, setStories] = useState<any[]>([]);

  // Derived State (Quarantine System)
  const liveCourses = courses.filter(c => c.status === 'published');
  const draftCourses = courses.filter(c => c.status === 'draft');

  // Generation Pipeline State
  const [generatingCourseId, setGeneratingCourseId] = useState<string | null>(null);
  const [reviewingCourseId, setReviewingCourseId] = useState<string | null>(null);

  // Course Editor State
  const [editingCourse, setEditingCourse] = useState<any | null>(null);

  // Custom Confirmation Modal State
  const [courseToDelete, setCourseToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 1. Initialize section from URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    const courseId = params.get('courseId');
    if (tab) setActiveSection(tab as AdminSection);
    if (courseId) {
      setGeneratingCourseId(courseId);
      setReviewingCourseId(courseId);
    }
  }, []);

  // 2. Sync activeSection and courseId to URL
  useEffect(() => {
    const url = new URL(window.location.href);
    const currentTab = url.searchParams.get('tab');
    const currentCourseId = url.searchParams.get('courseId');
    
    let changed = false;
    if (currentTab !== activeSection) {
      url.searchParams.set('tab', activeSection);
      changed = true;
    }
    
    const activeCourseId = generatingCourseId || reviewingCourseId;
    if (activeCourseId && currentCourseId !== activeCourseId) {
      url.searchParams.set('courseId', activeCourseId);
      changed = true;
    } else if (!activeCourseId && currentCourseId) {
      url.searchParams.delete('courseId');
      changed = true;
    }

    if (changed) {
      window.history.pushState({ tab: activeSection, courseId: activeCourseId }, '', url);
    }
  }, [activeSection, generatingCourseId, reviewingCourseId]);

  // 3. Handle browser Back/Forward (popstate)
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      if (event.state?.tab) {
        setActiveSection(event.state.tab);
        if (event.state.courseId) {
          setGeneratingCourseId(event.state.courseId);
          setReviewingCourseId(event.state.courseId);
        }
      } else {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        const courseId = params.get('courseId');
        if (tab) setActiveSection(tab as AdminSection);
        if (courseId) {
          setGeneratingCourseId(courseId);
          setReviewingCourseId(courseId);
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    fetchData();

    // REAL-TIME SYNC FOR ADMIN DASHBOARD
    const channel = supabase
      .channel('admin-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'courses' },
        () => {
          console.log("🔄 [Admin] Courses table changed. Refreshing...");
          fetchData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'units' },
        () => {
          console.log("🔄 [Admin] Units table changed. Refreshing...");
          fetchData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [activeSection]);

  const fetchData = async () => {
    try {
      if (activeSection === 'dashboard' || activeSection === 'courses' || activeSection === 'drafts') {
        const { data } = await supabase
          .from('courses')
          .select('*, units(*)')
          .order('created_at', { ascending: false })
          .order('unit_number', { ascending: true, referencedTable: 'units' });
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

  const confirmDeleteCourse = async () => {
    if (!courseToDelete) return;
    
    setIsDeleting(true);
    console.log(`[Admin] [Deletion] Triggering atomic delete for course: ${courseToDelete}`);
    
    try {
      // 🔥 FIX: Use direct Supabase deletion for better reliability and error reporting
      // Cascades (units, lessons, etc) are handled by DB-level ON DELETE CASCADE
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', courseToDelete);

      if (error) throw error;

      // 🔥 SUCCESS: Update local state immediately
      setCourses((prev) => prev.filter(c => c.id !== courseToDelete));
      setCourseToDelete(null);
      
      console.log(`[Admin] [Deletion] SUCCESS: Course ${courseToDelete} removed.`);
      
    } catch (err: any) {
      console.error('[Admin] [Deletion] FATAL ERROR:', err);
      // Ensure the error is communicated to the user with a UI alert
      alert(`Deletion Failed: ${err.message || 'Unknown error occurred during deletion'}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCourse = (id: string) => {
    setCourseToDelete(id);
  };

  const handleDeleteStory = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this story book?")) return;
    
    try {
      const { error } = await supabase
        .from('stories')
        .delete()
        .eq('id', id);

      if (error) throw error;

      // 🔥 SUCCESS: Update local state immediately
      setStories(prev => prev.filter(s => s.id !== id));
      console.log(`[Admin] Story ${id} deleted successfully.`);
    } catch (err: any) {
      console.error('[Admin] Story deletion failed:', err);
      alert(`Deletion Failed: ${err.message}`);
    }
  };

  const handleUpdateUnitVideo = async (unitId: string, videoUrl: string) => {
    const { error } = await supabase
      .from('units')
      .update({ video_url: videoUrl })
      .eq('id', unitId);
    
    if (!error) {
      fetchData(); // Refresh to show changes
      alert('Unit video updated successfully!');
    }
  };

  if (!isAdminUnlocked) {
    return <AdminLockScreen />;
  }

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
            { id: 'architect', icon: Cpu, label: 'Architect' },
            { id: 'pipeline', icon: Sparkles, label: 'AI Creator' },
            { id: 'drafts', icon: Edit3, label: 'Drafts' },
            { id: 'studio', icon: CheckCircle2, label: 'Studio' },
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
              <h3 className="text-4xl font-black text-white">{liveCourses.length}</h3>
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
              <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Draft Factory</p>
              <h3 className="text-4xl font-black text-white">{draftCourses.length}</h3>
              <p className="text-xs text-amber-400 font-bold mt-2">Units Awaiting Assembly</p>
            </div>
            <div className="mt-8 pt-6 border-t border-white/5 text-xs text-gray-600 font-medium italic">
              Quarantined from live end-user catalog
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
        <ContentFactoryDashboard 
          activeCourseId={generatingCourseId} 
          onClose={() => {
            setGeneratingCourseId(null);
            reset();
          }}
          onReview={(id) => {
            setReviewingCourseId(id);
            setActiveSection('studio');
          }}
        />
      )}

      {/* ── COURSE CATALOG (Management) ── */}
      {activeSection === 'courses' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
             <h2 className="text-xl font-black text-white">Published Catalog</h2>
             <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                <input type="text" placeholder="Search live courses..." className="bg-white/5 border border-white/10 rounded-xl px-10 py-2 text-xs text-white focus:outline-none focus:border-brand w-64" />
             </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {liveCourses.map((course) => (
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
                          {course.units?.length || 0} Units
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
                       <Video className="w-3.5 h-3.5" /> Unit Video Management
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {course.units?.sort((a: any, b: any) => a.unit_number - b.unit_number).map((unit: any, idx: number) => (
                        <div key={unit.id} className="bg-black/40 border border-white/5 rounded-2xl p-5 space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                               <p className="text-[10px] font-black text-gray-500">Unit {unit.unit_number}</p>
                               <p className="font-bold text-white text-sm">{unit.title}</p>
                            </div>
                            {unit.video_url && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                          </div>
                          
                          <div className="relative group">
                             <input 
                               type="text" 
                               defaultValue={unit.video_url || ''}
                               onBlur={(e) => {
                                 const val = e.target.value.trim();
                                 if (val !== unit.video_url) handleUpdateUnitVideo(unit.id, val);
                               }}
                               placeholder="YouTube or direct .mp4 URL"
                               className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-brand transition-all pr-12"
                             />
                             <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none opacity-50">
                               <ExternalLink className="w-3.5 h-3.5" />
                             </div>
                          </div>
 
                          {unit.video_url && (
                             <div className="mt-4 scale-[0.85] origin-top">
                                <UniversalVideoPlayer url={unit.video_url} title="Preview" className="w-full" />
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

      {/* ── DRAFT QUARANTINE ── */}
      {activeSection === 'drafts' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
             <h2 className="text-xl font-black text-white">Draft Quarantine</h2>
             <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                <input type="text" placeholder="Search drafts..." className="bg-white/5 border border-white/10 rounded-xl px-10 py-2 text-xs text-white focus:outline-none focus:border-brand w-64" />
             </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {draftCourses.map((course) => (
              <div key={course.id} className="glass-card rounded-3xl border border-white/10 bg-white/[0.02] p-6 hover:bg-white/[0.04] transition-colors">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-2xl">
                      📝
                    </div>
                    <div>
                      <h4 className="font-black text-white text-lg leading-none mb-2">{course.title}</h4>
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-white/10 text-gray-400">
                          {course.subject}
                        </span>
                        <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400">
                          {course.generation_status || 'draft'}
                        </span>
                        <span className="text-[9px] font-bold text-gray-500 italic">
                          Modified {new Date(course.updated_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => {
                        setGeneratingCourseId(course.id);
                        setActiveSection('pipeline');
                      }}
                      className="px-4 py-2 rounded-xl bg-brand text-white text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-brand/20 flex items-center gap-2"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Resume Generation
                    </button>
                    {course.generation_status === 'completed' && (
                      <button 
                        onClick={() => {
                          setReviewingCourseId(course.id);
                          setActiveSection('studio');
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-2"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Review & Publish
                      </button>
                    )}
                    <button 
                      onClick={() => handleDeleteCourse(course.id)}
                      className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500/20 transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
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
                             <button 
                               onClick={() => handleDeleteStory(story.id)}
                               className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/40 transition-all"
                             >
                               <Trash2 className="w-3.5 h-3.5 text-red-400" />
                             </button>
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

      {/* ── CURRICULUM ARCHITECT (Gemini 1.5) ── */}
      {activeSection === 'architect' && (
        <CurriculumArchitect 
          onGenerateContent={(courseId) => {
            setGeneratingCourseId(courseId);
            setActiveSection('pipeline');
          }} 
        />
      )}

      {/* ── VERIFICATION STUDIO (Review & Publish) ── */}
      {activeSection === 'studio' && (
        <ReviewStudio 
          activeCourseId={reviewingCourseId || ''} 
          onBack={() => setActiveSection('drafts')}
          onPublished={() => {
            fetchData();
            setActiveSection('courses');
          }}
        />
      )}

      {/* ── PREMIUM DELETION MODAL ── */}
      {courseToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" onClick={() => !isDeleting && setCourseToDelete(null)} />
           
           <div className="relative glass-card w-full max-w-md rounded-[2.5rem] border border-white/10 bg-[#0A0A0A] p-10 text-center shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="w-20 h-20 rounded-3xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-8">
                 <Trash2 className="w-10 h-10 text-red-500" />
              </div>
              
              <h3 className="text-2xl font-black text-white tracking-tighter mb-4">Permanent Deletion?</h3>
              <p className="text-gray-500 text-sm leading-relaxed mb-10">
                You are about to remove this course and all its AI-generated modules/questions. This action <span className="text-red-400 font-bold underline">cannot be undone</span>.
              </p>
              
              <div className="flex flex-col gap-3">
                 <button 
                   onClick={confirmDeleteCourse}
                   disabled={isDeleting}
                   className="w-full py-4 rounded-2xl bg-red-500 text-white text-xs font-black uppercase tracking-widest hover:bg-red-600 transition-all shadow-lg shadow-red-500/20 flex items-center justify-center gap-2"
                 >
                   {isDeleting ? (
                     <Loader2 className="w-4 h-4 animate-spin" />
                   ) : 'Confirm Delete'}
                 </button>
                 <button 
                   onClick={() => setCourseToDelete(null)}
                   disabled={isDeleting}
                   className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-xs font-black uppercase tracking-widest text-gray-400 hover:text-white transition-all"
                 >
                   Nevermind
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};
