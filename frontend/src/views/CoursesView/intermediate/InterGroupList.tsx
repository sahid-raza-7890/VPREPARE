import React from 'react';
import { INTER_CATALOG } from '../../../lib/courseCatalog';
import { Breadcrumb } from '../shared/Breadcrumb';

interface InterGroupListProps {
  onGoCatalog: () => void;
  onGoIntermediate: () => void;
  onSelectGroup: (groupId: string) => void;
}

export const InterGroupList: React.FC<InterGroupListProps> = ({
  onGoCatalog,
  onGoIntermediate,
  onSelectGroup,
}) => (
  <div className="space-y-6">
    <Breadcrumb crumbs={[{ label: 'Courses', onClick: onGoCatalog }, { label: 'Intermediate', onClick: onGoIntermediate }]} />

    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {INTER_CATALOG.map((group) => (
        <button
          key={group.id}
          type="button"
          onClick={() => onSelectGroup(group.id)}
          className="rounded-[24px] border border-white/10 bg-[rgb(var(--bg-card))] p-5 text-left transition-all hover:-translate-y-1"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="text-4xl font-black" style={{ color: group.color }}>
                {group.id}
              </div>
              <div className="mt-2 text-sm text-gray-400">{group.label}</div>
            </div>
            <span className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em]" style={{ backgroundColor: `${group.color}15`, color: group.color }}>
              2 Years
            </span>
          </div>
        </button>
      ))}
    </div>
  </div>
);
