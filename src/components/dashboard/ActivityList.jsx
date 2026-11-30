import React from 'react';
import { LineChart, Apple, Share2, Baby, Clock } from 'lucide-react';
import { EmptyState } from '../ui';
import { cn } from '../../utils/cn';

const TYPE_ICONS = {
  measurement: { icon: LineChart, bg: 'bg-[#EAF6F0] text-[#167D52]' },
  ration: { icon: Apple, bg: 'bg-[#FEF3C7] text-[#B45309]' },
  referral: { icon: Share2, bg: 'bg-[#FEE2E2] text-[#DC2626]' },
  registration: { icon: Baby, bg: 'bg-[#E0F2FE] text-[#0369A1]' },
};

export const ActivityList = ({ items = [], className = '' }) => {
  if (!items || items.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title="No recent activities"
        description="Logged field entries will appear here in chronological order."
      />
    );
  }

  return (
    <div className={cn('relative space-y-4 before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E8EEE6]', className)}>
      {items.map((act) => {
        const typeConfig = TYPE_ICONS[act.type] || TYPE_ICONS.measurement;
        const Icon = typeConfig.icon;

        return (
          <div key={act.id} className="relative flex items-start gap-3 pl-1 group">
            {/* Timeline Dot */}
            <div
              className={cn(
                'relative z-10 w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-xs border border-white',
                typeConfig.bg
              )}
            >
              <Icon className="w-3.5 h-3.5" />
            </div>

            {/* Event Description */}
            <div className="flex-1 min-w-0 bg-[#F9FAF7] hover:bg-[#F4F7F2] p-3 rounded-xl border border-[#E8EEE6] transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h5 className="text-xs font-semibold text-[#132A1E]">
                  {act.title}
                </h5>
                <span className="text-[10px] text-[#64748B] font-mono shrink-0">
                  {act.time}
                </span>
              </div>
              <p className="text-xs text-[#64748B] mt-0.5 leading-relaxed">
                {act.description}
              </p>
              <span className="text-[10px] text-[#167D52] font-medium block mt-1">
                By {act.actor}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default ActivityList;
