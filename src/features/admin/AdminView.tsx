import React, { useState, useRef } from 'react';
import { useContentPipeline } from '../../hooks/useContentPipeline';
import { Upload, FileText, Loader2, CheckCircle2, AlertTriangle, BookOpen, Sparkles } from 'lucide-react';

type AdminTab = 'upload' | 'paste';

export const AdminView: React.FC = () => {
  const { state, processFile, processContent, reset } = useContentPipeline();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('upload');
  const [subject, setSubject] = useState('');
  const [domain, setDomain] = useState('school');
  const [dragOver, setDragOver] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const domainLabel = domain.charAt(0).toUpperCase() + domain.slice(1);

  const handleFileSelect = async (file: File) => {
    if (!subject.trim()) {
      alert('Please enter the subject before uploading.');
      return;
    }
    await processFile(file, subject.trim(), domain, domainLabel);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFileSelect(file);
  };

  const handlePasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      alert('Please enter the subject.');
      return;
    }
    if (pasteText.trim().length < 100) {
      alert('Please paste at least a few paragraphs of content.');
      return;
    }
    await processContent(pasteText.trim(), subject.trim(), domain, domainLabel);
  };

  const isProcessing = !['idle', 'done', 'error'].includes(state.status);

  const statusIcon = {
    idle: null,
    extracting: <FileText className="w-5 h-5 text-blue-400 animate-pulse" />,
    parsing: <Sparkles className="w-5 h-5 text-purple-400 animate-pulse" />,
    generating_quiz: <BookOpen className="w-5 h-5 text-amber-400 animate-pulse" />,
    saving: <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />,
    done: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
    error: <AlertTriangle className="w-5 h-5 text-red-400" />,
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in pb-20">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-[10px] font-black uppercase tracking-widest text-red-400 mb-4">
          🔒 Super Admin Only
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">Content Command Center</h1>
        <p className="text-gray-500 mt-2 text-sm">Upload your course PDFs/DOCs → AI structures them → Quizzes auto-generated.</p>
      </div>

      {/* Tab Switcher */}
      <div className="flex gap-2">
        {[
          { id: 'upload' as AdminTab, label: '📄 Upload File', desc: 'PDF / DOC / TXT' },
          { id: 'paste' as AdminTab, label: '📋 Paste Content', desc: 'Copy-paste text' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); reset(); }}
            className={`flex-1 p-4 rounded-2xl border transition-all text-left ${
              activeTab === tab.id
                ? 'border-brand/40 bg-brand/5'
                : 'border-white/10 bg-white/[0.02] hover:border-white/20'
            }`}
          >
            <p className="text-sm font-black text-white">{tab.label}</p>
            <p className="text-[10px] text-gray-500 mt-0.5">{tab.desc}</p>
          </button>
        ))}
      </div>

      {/* Configuration Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Subject *</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand transition-colors"
            placeholder="e.g. Physics, Mathematics, Java"
            disabled={isProcessing}
          />
        </div>
        <div>
          <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">Education Domain</label>
          <select
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand transition-colors"
            disabled={isProcessing}
          >
            <option value="school">School</option>
            <option value="intermediate">Intermediate</option>
            <option value="college">College</option>
            <option value="professional">Professional</option>
            <option value="master">Master</option>
          </select>
        </div>
      </div>

      {/* Upload Zone */}
      {activeTab === 'upload' && (
        <div
          className={`relative rounded-[2rem] border-2 border-dashed p-12 sm:p-16 text-center transition-all cursor-pointer ${
            dragOver
              ? 'border-brand bg-brand/5 scale-[1.01]'
              : isProcessing
              ? 'border-white/10 bg-white/[0.02] cursor-wait'
              : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
          }`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleFileDrop}
          onClick={() => !isProcessing && fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileSelect(file);
            }}
          />
          
          {!isProcessing ? (
            <>
              <Upload className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-lg font-black text-white mb-2">
                {dragOver ? 'Drop your file here' : 'Drag & drop your file here'}
              </p>
              <p className="text-xs text-gray-500">
                Supports PDF, DOC, DOCX, TXT • AI will auto-structure it into course modules
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-brand/10 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-brand animate-spin" />
              </div>
              <p className="text-sm text-white font-bold">{state.progress}</p>
            </div>
          )}
        </div>
      )}

      {/* Paste Zone */}
      {activeTab === 'paste' && (
        <form onSubmit={handlePasteSubmit} className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest mb-2">
              Paste your full course content below
            </label>
            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              className="w-full h-64 bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-brand transition-colors resize-none font-mono"
              placeholder="Paste the entire PDF/document text here...&#10;&#10;The AI will automatically split this into organized modules and generate quizzes."
              disabled={isProcessing}
            />
            <p className="text-[10px] text-gray-600 mt-1">
              {pasteText.length} characters • {pasteText.length < 100 ? 'Need at least 100 characters' : '✓ Ready'}
            </p>
          </div>
          <button
            type="submit"
            disabled={isProcessing || pasteText.trim().length < 100 || !subject.trim()}
            className="w-full bg-brand hover:bg-brand/90 text-white font-black py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(var(--brand-rgb),0.3)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {state.progress}
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                Process with AI & Create Course
              </>
            )}
          </button>
        </form>
      )}

      {/* Status Display */}
      {(state.status === 'done' || state.status === 'error') && (
        <div className={`rounded-2xl border p-6 flex items-start gap-4 ${
          state.status === 'done'
            ? 'bg-emerald-500/5 border-emerald-500/20'
            : 'bg-red-500/5 border-red-500/20'
        }`}>
          {statusIcon[state.status]}
          <div className="flex-1">
            <p className={`text-sm font-bold ${state.status === 'done' ? 'text-emerald-400' : 'text-red-400'}`}>
              {state.status === 'done' ? state.progress : state.error}
            </p>
            {state.status === 'done' && (
              <p className="text-xs text-gray-500 mt-1">
                The course is now live in the Courses catalog. Students can enroll immediately.
              </p>
            )}
          </div>
          <button
            onClick={reset}
            className="text-xs font-bold text-gray-400 hover:text-white px-3 py-1.5 border border-white/10 rounded-lg transition-colors"
          >
            {state.status === 'done' ? 'Upload Another' : 'Try Again'}
          </button>
        </div>
      )}

      {/* Pipeline Progress Steps */}
      {isProcessing && (
        <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-6">
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-4">Pipeline Progress</p>
          <div className="space-y-3">
            {[
              { key: 'extracting', label: 'Extracting text from file' },
              { key: 'parsing', label: 'AI structuring content into modules' },
              { key: 'saving', label: 'Saving course to database' },
              { key: 'generating_quiz', label: 'AI generating quiz questions' },
            ].map((step) => {
              const steps = ['extracting', 'parsing', 'saving', 'generating_quiz'];
              const currentIdx = steps.indexOf(state.status);
              const stepIdx = steps.indexOf(step.key);
              const isDone = stepIdx < currentIdx;
              const isCurrent = stepIdx === currentIdx;

              return (
                <div key={step.key} className="flex items-center gap-3">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                    isDone ? 'bg-emerald-500/20 text-emerald-400' :
                    isCurrent ? 'bg-brand/20 text-brand' :
                    'bg-white/5 text-gray-600'
                  }`}>
                    {isDone ? '✓' : isCurrent ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (stepIdx + 1)}
                  </div>
                  <span className={`text-sm ${
                    isDone ? 'text-emerald-400' :
                    isCurrent ? 'text-white font-bold' :
                    'text-gray-600'
                  }`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* How It Works */}
      <div className="glass-card rounded-[2rem] p-8 border border-white/10 bg-white/[0.02]">
        <h2 className="text-lg font-black text-white mb-6">How the AI Pipeline Works</h2>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[
            { step: '1', icon: '📄', title: 'Upload', desc: 'Drop a PDF/DOC or paste text content' },
            { step: '2', icon: '🧠', title: 'AI Parse', desc: 'Gemini AI splits it into structured modules' },
            { step: '3', icon: '📝', title: 'Quiz Gen', desc: 'Auto-generates 10 questions per module' },
            { step: '4', icon: '🚀', title: 'Live', desc: 'Course is instantly available to all students' },
          ].map((item) => (
            <div key={item.step} className="text-center p-4 rounded-xl bg-white/[0.02]">
              <div className="text-3xl mb-2">{item.icon}</div>
              <p className="text-xs font-black text-white uppercase tracking-widest">{item.title}</p>
              <p className="text-[10px] text-gray-500 mt-1">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
