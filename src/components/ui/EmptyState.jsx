import React from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '../../utils/cn';

export const EmptyState = ({
  icon: Icon = Inbox,
  title = 'No records found',
  description = 'There is currently no data to display in this section.',
  action,
  className = '',
}) => {
  return (
    <div
      className={cn(
        'p-8 text-center flex flex-col items-center justify-center space-y-3 rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F9FAF7]/60',
        className
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-[#EAF6F0] text-[#167D52] flex items-center justify-center shadow-xs">
        <Icon className="w-6 h-6" />
      </div>
      <div className="space-y-1 max-w-sm">
        <h4 className="text-sm font-semibold text-[#132A1E]">{title}</h4>
        <p className="text-xs text-[#64748B] leading-relaxed">{description}</p>
      </div>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
};

export default EmptyState;
