import React from 'react';
import { COURSE_CATALOG } from '../../lib/constants';
import { useUserStore } from '../../store/userStore';

interface SkillTreeProps {
  onStartCourse: (mod: any) => void;
  activeDomain: string;
}

export const SkillTree: React.FC<SkillTreeProps> = ({ onStartCourse, activeDomain }) => {
  const { completedModules, enrolledCourses } = useUserStore();

  const filtered = COURSE_CATALOG.filter(c => 
    (activeDomain === 'all' || c.domain === activeDomain) &&
    (enrolledCourses.includes(c.id) || completedModules.includes(c.id))
  );

  // Group by subject
  const subjects = Array.from(new Set(filtered.map(c => c.subject)));

  return (
    <div className="space-y-10">
      {subjects.map(subject => {
        const subjectCourses = filtered.filter(c => c.subject === subject);
        if (subjectCourses.length === 0) return null;

        return (
          <div key={subject} className="relative">
            {/* Subject Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="w-9 h-9 rounded-xl flex items-center justify-center text-lg" style={{ background: `${subjectCourses[0].color}20`, border: `1px solid ${subjectCourses[0].color}40` }}>
                {subjectCourses[0].emoji}
              </div>
              <div>
                <h3 className="text-sm font-black text-white uppercase tracking-widest">{subject}</h3>
                <p className="text-[10px] text-gray-500 font-bold">{subjectCourses.filter(c => completedModules.includes(c.id)).length}/{subjectCourses.length} completed</p>
              </div>
            </div>

            {/* Vertical Roadmap */}
            <div className="relative ml-[18px] pl-8 border-l-2 border-white/10 space-y-4">
              {subjectCourses.map((mod, idx) => {
                const isDone = completedModules.includes(mod.id);
                const isLocked = mod.prerequisiteId !== undefined && !completedModules.includes(mod.prerequisiteId);
                const prereq = mod.prerequisiteId ? COURSE_CATALOG.find(c => c.id === mod.prerequisiteId) : null;

                return (
                  <div key={mod.id} className="relative group">
                    {/* Connector Node */}
                    <div className={`absolute -left-[41px] top-4 w-4 h-4 rounded-full border-2 transition-all z-10
                      ${isDone
                        ? 'bg-[#22c55e] border-[#22c55e] shadow-[0_0_10px_rgba(34,197,94,0.5)]'
                        : isLocked
                          ? 'bg-gray-800 border-gray-600'
                          : 'bg-brand border-brand shadow-[0_0_10px_rgba(var(--brand-rgb),0.4)]'
                      }`}
                    >
                      {isDone && (
                        <svg className="w-2.5 h-2.5 text-white absolute top-0.5 left-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                      {isLocked && <span className="absolute -top-0.5 -left-0.5 text-[8px]">🔒</span>}
                    </div>

                    {/* Connecting Line Glow — when completed */}
                    {isDone && idx < subjectCourses.length - 1 && (
                      <div className="absolute -left-[34px] top-8 w-[2px] h-[calc(100%+16px)] bg-[#22c55e]/30 z-0" />
                    )}

                    {/* Card */}
                    <div className={`rounded-2xl p-4 border transition-all duration-300 flex items-center gap-4
                      ${isDone
                        ? 'bg-[#22c55e]/5 border-[#22c55e]/20 hover:border-[#22c55e]/40'
                        : isLocked
                          ? 'bg-white/[0.02] border-white/5 opacity-50 cursor-not-allowed'
                          : 'bg-[rgb(var(--bg-card))] border-white/5 hover:border-brand/30 hover:-translate-y-0.5 cursor-pointer'
                      }`}
                      onClick={() => !isLocked && onStartCourse(mod)}
                    >
                      {/* Icon */}
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${isLocked ? 'grayscale' : ''}`}
                        style={{ background: `${mod.color}15`, border: `1px solid ${mod.color}30` }}>
                        {isLocked ? '🔒' : mod.emoji}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className={`text-sm font-bold leading-snug mb-1 truncate ${isLocked ? 'text-gray-500' : 'text-white'}`}>{mod.title}</h4>
                        <div className="flex items-center gap-3 text-[10px] text-gray-500 font-bold">
                          <span>📄 {mod.pages}p</span>
                          <span>⏱ {mod.time}</span>
                          <span style={{ color: mod.color }}>+{mod.reward} pts</span>
                        </div>
                        {isLocked && prereq && (
                          <p className="text-[10px] text-orange-400/80 font-bold mt-1.5 flex items-center gap-1">
                            <span>🔐</span> Complete "{prereq.title}" first
                          </p>
                        )}
                      </div>

                      {/* Status Badge */}
                      <div className="shrink-0">
                        {isDone ? (
                          <span className="text-[9px] font-black text-[#22c55e] bg-[#22c55e]/10 border border-[#22c55e]/20 px-3 py-1.5 rounded-lg uppercase tracking-widest">✓ Done</span>
                        ) : isLocked ? (
                          <span className="text-[9px] font-black text-gray-600 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg uppercase tracking-widest">Locked</span>
                        ) : (
                          <span className="text-[9px] font-black text-brand bg-brand/10 border border-brand/20 px-3 py-1.5 rounded-lg uppercase tracking-widest group-hover:bg-brand group-hover:text-white transition-all">Start →</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};
