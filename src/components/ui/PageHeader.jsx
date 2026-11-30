import React from 'react';
import { cn } from '../../utils/cn';

export const PageHeader = ({
  title,
  description,
  badge,
  breadcrumb,
  actions,
  className = '',
}) => {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 pb-6 border-b border-[#E8EEE6] sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="space-y-1.5">
        {breadcrumb && <div className="mb-1 text-xs text-[#64748B]">{breadcrumb}</div>}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#132A1E]">
            {title}
          </h1>
          {badge && <div>{badge}</div>}
        </div>
        {description && (
          <p className="text-xs sm:text-sm text-[#64748B] max-w-3xl leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2.5 shrink-0 pt-1 sm:pt-0">{actions}</div>
      )}
    </div>
  );
};

export default PageHeader;
