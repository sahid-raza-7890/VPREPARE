import React from 'react';

interface Crumb {
  label: string;
  onClick: () => void;
}

interface BreadcrumbProps {
  crumbs: Crumb[];
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ crumbs }) => (
  <div className="flex flex-wrap items-center gap-2">
    {crumbs.map((crumb, index) => {
      const isLast = index === crumbs.length - 1;
      return (
        <React.Fragment key={`${crumb.label}-${index}`}>
          <button
            type="button"
            onClick={!isLast ? crumb.onClick : undefined}
            className={`flex items-center gap-1 text-xs font-bold transition-colors ${
              isLast ? 'cursor-default font-black text-white' : 'cursor-pointer text-gray-500 hover:text-white'
            }`}
          >
            {index === 0 && (
              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path d="M10.707 1.707a1 1 0 00-1.414 0l-7 7A1 1 0 003 10.414V17a2 2 0 002 2h3.5a.5.5 0 00.5-.5V14a1 1 0 011-1h1a1 1 0 011 1v4.5a.5.5 0 00.5.5H15a2 2 0 002-2v-6.586a1 1 0 00-.293-.707l-6-6z" />
              </svg>
            )}
            <span>{crumb.label}</span>
          </button>
          {!isLast && <span className="text-xs font-bold text-gray-600">›</span>}
        </React.Fragment>
      );
    })}
  </div>
);
