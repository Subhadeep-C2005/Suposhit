import React from 'react';
import { AlertTriangle, Phone, Calendar, ArrowRight, ShieldAlert } from 'lucide-react';
import { Badge, Button, EmptyState } from '../ui';
import { cn } from '../../utils/cn';

export const PriorityList = ({ items = [], onTakeAction, className = '' }) => {
  if (!items || items.length === 0) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="No priority follow-ups pending"
        description="All registered children in this Anganwadi center are currently stable and up to date."
      />
    );
  }

  return (
    <div className={cn('divide-y divide-[#F0F4EE] overflow-hidden', className)}>
      {items.map((item) => (
        <div
          key={item.id}
          className="p-3.5 sm:p-4 hover:bg-[#F9FAF7] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
        >
          {/* Child Identity & Severity Badge */}
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={cn(
                'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5',
                item.category === 'SAM'
                  ? 'bg-[#FEE2E2] text-[#DC2626] border border-[#FECACA]'
                  : item.category === 'Anemia'
                  ? 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]'
                  : 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]'
              )}
            >
              <AlertTriangle className="w-4 h-4" />
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-[#132A1E] group-hover:text-[#167D52] transition-colors">
                  {item.childName}
                </span>
                <span className="text-xs text-[#64748B]">
                  ({item.age} &bull; {item.gender})
                </span>
                <Badge variant={item.categoryVariant || 'warning'} size="sm" dot>
                  {item.categoryLabel || item.category}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                <span className="text-[#334A3E] font-medium">
                  Mother: {item.motherName}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  Checked: {item.lastCheckup}
                </span>
                {item.contact && (
                  <span className="flex items-center gap-1 text-[#167D52] font-mono text-[11px]">
                    <Phone className="w-3 h-3" />
                    {item.contact}
                  </span>
                )}
              </div>

              <p className="text-xs font-medium text-[#167D52] bg-[#EAF6F0] px-2 py-0.5 rounded inline-block">
                Action: {item.assignedAction}
              </p>
            </div>
          </div>

          {/* Action Trigger Button */}
          <div className="flex items-center gap-2 sm:self-center shrink-0 pt-1 sm:pt-0">
            <Button
              variant="outline"
              size="sm"
              icon={ArrowRight}
              onClick={() => (onTakeAction ? onTakeAction(item) : null)}
              className="w-full sm:w-auto"
            >
              Take Action
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default PriorityList;
