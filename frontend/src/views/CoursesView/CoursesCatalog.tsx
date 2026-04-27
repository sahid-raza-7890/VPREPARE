import React, { useMemo, useState } from 'react';
import {
  COLLEGE_CATALOG,
  COURSE_CATALOG,
  INTER_CATALOG,
  SCHOOL_CATALOG,
  type Subject,
} from '../../lib/courseCatalog';
import { Breadcrumb } from './shared/Breadcrumb';
import { useDynamicCatalog, type DynamicSubject } from '../../hooks/useDynamicCatalog';
import { Sparkles, Layers } from 'lucide-react';

interface CoursesCatalogProps {
  completedCount: number;
  onGoCatalog: () => void;
  onGoSchool: () => void;
  onGoIntermediate: () => void;
  onGoCollege: () => void;
  onSelectSubject?: (subject: Subject) => void;
}

const domainCards = [
  { title: 'School', subtitle: 'Class 1–10 · Board-based learning path', accent: '#3b82f6', icon: '🏫' },
  { title: 'Intermediate', subtitle: 'Science · Commerce · Arts · Humanities', accent: '#8b5cf6', icon: '📚' },
  { title: 'College', subtitle: 'B.Tech · Degree · Pharmacy · Law · MBBS · MBA · MCA', accent: '#10b981', icon: '🎓' },
] as const;

interface SearchResult {
  subject: Subject | DynamicSubject;
  domain: string;
  domainDetail: string;
  color: string;
}




export const CoursesCatalog: React.FC<CoursesCatalogProps> = ({
  completedCount,
  onGoCatalog,
  onGoSchool,
  onGoIntermediate,
  onGoCollege,
  onSelectSubject,
}) => {
  const { all: dynamicCourses } = useDynamicCatalog();
  const handlers = [onGoSchool, onGoIntermediate, onGoCollege];
  const [searchQuery, setSearchQuery] = useState('');

  const searchIndex = useMemo(() => {
    const results: SearchResult[] = [];

    // School subjects
    for (const schoolClass of SCHOOL_CATALOG) {
      for (const subject of schoolClass.subjects) {
        results.push({ subject, domain: 'School', domainDetail: `Class ${schoolClass.classNum}`, color: '#3b82f6' });
      }
    }

    // Inter subjects
    for (const group of INTER_CATALOG) {
      for (const year of [1, 2] as const) {
        for (const subject of group.years[year]) {
          results.push({ subject, domain: 'Intermediate', domainDetail: `${group.label} · Year ${year}`, color: group.color });
        }
      }
    }

    // College subjects
    for (const degree of COLLEGE_CATALOG) {
      for (const branch of degree.branches) {
        for (const subject of branch.subjects) {
          results.push({ subject, domain: 'College', domainDetail: `${degree.label} · ${branch.name}`, color: degree.color });
        }
      }
    }

    // ── DATABASE DYNAMIC COURSES ──
    for (const subject of dynamicCourses) {
      const domainLabel = subject.domain.charAt(0).toUpperCase() + subject.domain.slice(1);
      results.push({
        subject,
        domain: domainLabel,
        domainDetail: 'AI Generated Library',
        color: '#8b5cf6'
      });
    }

    return results;
  }, [dynamicCourses]);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) return [];
    const q = searchQuery.toLowerCase();
    return searchIndex.filter(
      (r) =>
        r.subject.name.toLowerCase().includes(q) ||
        r.subject.badge.toLowerCase().includes(q) ||
        r.subject.desc.toLowerCase().includes(q) ||
        r.domain.toLowerCase().includes(q) ||
        r.domainDetail.toLowerCase().includes(q) ||
        r.subject.units.some((u: any) => u.name.toLowerCase().includes(q))
    ).slice(0, 12);
  }, [searchQuery, searchIndex]);

  const isSearching = searchQuery.trim().length >= 2;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Breadcrumb crumbs={[{ label: 'Courses', onClick: onGoCatalog }]} />
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-black text-white">
          <span>{completedCount}</span>
          <span className="text-gray-400">/</span>
          <span>{COURSE_CATALOG.length} completed</span>
        </div>
      </div>

      {/* 🔍 Global Search */}
      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
          <svg
            className="w-5 h-5 text-gray-500 group-focus-within:text-brand transition-colors"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search subjects or courses..."
          className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-sm font-bold text-white placeholder:text-gray-600 focus:outline-none focus:border-brand/50 focus:bg-white/[0.08] transition-all min-h-[44px]"
          style={{ fontSize: '16px' }}
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery('')}
            className="absolute inset-y-0 right-0 pr-5 flex items-center text-gray-500 hover:text-white transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Search Results */}
      {isSearching && (
        <div className="space-y-3 animate-[slide-up-fade_0.2s_ease-out]">
          <p className="text-[10px] sm:text-xs font-black text-gray-500 uppercase tracking-widest px-1">
            {searchResults.length > 0
              ? `${searchResults.length} result${searchResults.length !== 1 ? 's' : ''} found`
              : 'No results found'}
          </p>

          {searchResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {searchResults.map((result, idx) => (
                <button
                  key={`${result.subject.id}-${idx}`}
                  onClick={() => onSelectSubject?.(result.subject)}
                  className="group/card rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 text-left transition-all hover:-translate-y-1 hover:border-white/20 min-h-[44px]"
                >
                   <div className="flex items-center gap-3 mb-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 relative"
                      style={{ backgroundColor: `${result.color}15` }}
                    >
                      {result.subject.icon}
                      {(result.subject as any).isNew && (
                        <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4">
                           <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand opacity-75"></span>
                           <span className="relative inline-flex rounded-full h-4 w-4 bg-brand border-2 border-black flex items-center justify-center">
                              <Sparkles className="w-2 h-2 text-white" />
                           </span>
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-black text-white truncate flex items-center gap-2">
                        {result.subject.name}
                        {(result.subject as any).isNew && (
                          <span className="text-[7px] font-black bg-brand px-1.5 py-0.5 rounded text-white uppercase tracking-tighter shadow-[0_0_10px_rgba(var(--brand-rgb),0.5)]">NEW</span>
                        )}
                      </h4>
                      <p className="text-[10px] font-bold text-gray-500 truncate">{result.domainDetail}</p>
                    </div>
                    <span
                      className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-lg border shrink-0"
                      style={{ backgroundColor: `${result.color}10`, borderColor: `${result.color}30`, color: result.color }}
                    >
                      {result.domain}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-xs text-gray-500 leading-relaxed line-clamp-2">{result.subject.desc}</p>
                  <div className="flex items-center gap-3 mt-3 text-[10px] font-bold text-gray-600">
                    <span className="flex items-center gap-1">
                      <Layers className="w-3 h-3" />
                      {result.subject.pages} Units
                    </span>
                    <span>{result.subject.time}</span>
                    <span className="text-amber-400 ml-auto">+{result.subject.pts} pts</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {searchResults.length === 0 && (
            <div className="text-center py-10">
              <span className="text-3xl mb-3 block">🔍</span>
              <p className="text-sm text-gray-500">No subjects or chapters match "<span className="text-white font-bold">{searchQuery}</span>"</p>
              <p className="text-xs text-gray-600 mt-1">Try searching for "Physics", "Mathematics", "Java", etc.</p>
            </div>
          )}
        </div>
      )}

      {/* Domain Cards (hidden during search) */}
      {!isSearching && (
        <div className="space-y-12">
          <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {domainCards.map((card, index) => (
              <button
                key={card.title}
                type="button"
                onClick={handlers[index]}
                className="group relative overflow-hidden rounded-[28px] border border-white/10 bg-[rgb(var(--bg-card))] p-7 text-left transition-all hover:-translate-y-1 hover:border-white/20"
              >
                <div
                  className="absolute inset-0 opacity-80"
                  style={{
                    background: `radial-gradient(circle at top right, ${card.accent}33, transparent 45%), linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0))`,
                  }}
                />
                <div className="relative flex min-h-[220px] flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-3xl" style={{ backgroundColor: `${card.accent}18`, color: card.accent }}>
                      {card.icon}
                    </div>
                    <span className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.24em]" style={{ backgroundColor: `${card.accent}15`, color: card.accent }}>
                      Explore
                    </span>
                  </div>
                  <div>
                    <h2 className="font-jakarta text-2xl font-black text-white">{card.title}</h2>
                    <p className="mt-3 max-w-xs text-sm leading-relaxed text-gray-400">{card.subtitle}</p>
                  </div>
                  <div className="mt-6 text-xs font-black uppercase tracking-[0.24em] text-gray-500 transition-colors group-hover:text-white">Open Section →</div>
                </div>
              </button>
            ))}
          </div>

          {/* 🚀 AI Generation Library Shelf */}
          {dynamicCourses.length > 0 && (
            <div className="animate-[slide-up-fade_0.6s_ease-out]">
              <div className="flex items-center gap-3 mb-8">
                 <div className="w-10 h-10 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand">
                   <Sparkles className="w-5 h-5" />
                 </div>
                 <div>
                   <h3 className="text-xl font-black text-white uppercase tracking-tighter italic">AI Generation Library</h3>
                   <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Community-Created Knowledge Matrices</p>
                 </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {dynamicCourses.map((subject) => (
                  <button
                    key={subject.id}
                    onClick={() => onSelectSubject?.(subject)}
                    className="group relative flex flex-col p-6 rounded-[2rem] border border-white/5 bg-white/[0.02] hover:border-brand/40 hover:bg-brand/[0.02] transition-all text-left"
                  >
                    <div className="flex items-center gap-4 mb-5">
                      <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
                        {subject.icon}
                      </div>
                      <div>
                         <div className="flex items-center gap-2 mb-1">
                            <span className="px-2 py-0.5 rounded-md bg-brand/10 border border-brand/20 text-[8px] font-black text-brand uppercase tracking-widest">V2 Unit Link</span>
                            {subject.isNew && <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[8px] font-black text-emerald-400 uppercase tracking-widest">New</span>}
                         </div>
                         <h4 className="text-lg font-black text-white tracking-tight leading-tight">{subject.name}</h4>
                      </div>
                    </div>
                    
                    <p className="text-xs text-gray-500 line-clamp-2 mb-6 leading-relaxed">
                       {subject.desc}
                    </p>

                    <div className="mt-auto flex items-center justify-between">
                       <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1.5 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                             <Layers className="w-3.5 h-3.5 text-brand" />
                             {subject.units.length} Units
                          </div>
                       </div>
                       <div className="text-[10px] font-black text-amber-400 uppercase tracking-[0.2em]">+{subject.pts} V</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
