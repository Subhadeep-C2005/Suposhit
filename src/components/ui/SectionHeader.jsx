import React from 'react';
import { cn } from '../../utils/cn';

export const SectionHeader = ({
  title,
  subtitle,
  action,
  icon: Icon,
  className = '',
}) => {
  return (
    <div className={cn('flex items-center justify-between gap-3 mb-4', className)}>
      <div className="flex items-center gap-2.5">
        {Icon && (
          <div className="w-8 h-8 rounded-lg bg-[#EAF6F0] text-[#167D52] flex items-center justify-center shrink-0 border border-[#9DD2BC]/40">
            <Icon className="w-4 h-4" />
          </div>
        )}
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[#132A1E] tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
};

export default SectionHeader;
