import React from 'react';
import {
  Users,
  AlertTriangle,
  Clock,
  CheckCircle2,
  AlertOctagon,
  ClipboardList,
  Scale,
} from 'lucide-react';

export const SupervisorKpiCards = ({ kpis = {}, activeFilter = null, onSelectFilter }) => {
  const cards = [
    {
      id: 'total',
      label: 'Total Registered Children',
      count: kpis.totalRegistered ?? 0,
      subtext: 'Across 4 monitored centres',
      icon: Users,
      bgColor: 'bg-white',
      borderColor: 'border-slate-200',
      iconBg: 'bg-slate-100 text-slate-700',
      countColor: 'text-slate-900',
      filterKey: null,
      filterValue: null,
    },
    {
      id: 'urgent',
      label: 'Urgent Human Review',
      count: kpis.urgentReviewCount ?? 0,
      subtext: 'Acute faltering or SAM drop',
      icon: AlertOctagon,
      bgColor: 'bg-rose-50/60',
      borderColor: 'border-rose-200',
      iconBg: 'bg-rose-100 text-rose-700',
      countColor: 'text-rose-900',
      filterKey: 'priority',
      filterValue: 'URGENT_HUMAN_REVIEW',
      actionable: true,
    },
    {
      id: 'followup',
      label: 'Follow-up Attention',
      count: kpis.followUpAttentionCount ?? 0,
      subtext: 'Stagnation or sub-benchmark velocity',
      icon: Clock,
      bgColor: 'bg-amber-50/60',
      borderColor: 'border-amber-200',
      iconBg: 'bg-amber-100 text-amber-700',
      countColor: 'text-amber-900',
      filterKey: 'priority',
      filterValue: 'FOLLOW_UP_ATTENTION',
      actionable: true,
    },
    {
      id: 'quality',
      label: 'Measurement Quality Flags',
      count: kpis.measurementQualityCount ?? 0,
      subtext: 'Technique or plausibility alerts',
      icon: Scale,
      bgColor: 'bg-indigo-50/60',
      borderColor: 'border-indigo-200',
      iconBg: 'bg-indigo-100 text-indigo-700',
      countColor: 'text-indigo-900',
      filterKey: 'signalType',
      filterValue: 'MEASUREMENT_QUALITY_FLAG',
      actionable: true,
    },
    {
      id: 'pending_tasks',
      label: 'Pending Follow-ups',
      count: kpis.pendingFollowUpsCount ?? 0,
      subtext: 'Active tasks awaiting completion',
      icon: ClipboardList,
      bgColor: 'bg-sky-50/60',
      borderColor: 'border-sky-200',
      iconBg: 'bg-sky-100 text-sky-700',
      countColor: 'text-sky-900',
      filterKey: 'followUpStatus',
      filterValue: 'Pending',
      actionable: true,
    },
    {
      id: 'overdue_tasks',
      label: 'Overdue Follow-ups',
      count: kpis.overdueFollowUpsCount ?? 0,
      subtext: 'Past due date needing supervisor attention',
      icon: AlertTriangle,
      bgColor: 'bg-red-50/70',
      borderColor: 'border-red-300',
      iconBg: 'bg-red-100 text-red-700',
      countColor: 'text-red-950',
      filterKey: 'followUpStatus',
      filterValue: 'Overdue',
      actionable: true,
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected =
          card.filterKey &&
          activeFilter &&
          activeFilter[card.filterKey] === card.filterValue;

        return (
          <div
            key={card.id}
            onClick={() => {
              if (card.actionable && onSelectFilter) {
                if (isSelected) {
                  onSelectFilter(card.filterKey, 'all');
                } else {
                  onSelectFilter(card.filterKey, card.filterValue);
                }
              }
            }}
            className={`p-3.5 sm:p-4 rounded-xl border transition-all duration-200 ${card.bgColor} ${card.borderColor} ${
              card.actionable ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5' : ''
            } ${isSelected ? 'ring-2 ring-[#167D52] shadow-sm' : ''}`}
            role={card.actionable ? 'button' : 'region'}
            tabIndex={card.actionable ? 0 : undefined}
            aria-label={`${card.label}: ${card.count}`}
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-slate-700 line-clamp-1">
                {card.label}
              </span>
              <div className={`p-1.5 rounded-lg shrink-0 ${card.iconBg}`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className={`text-2xl sm:text-3xl font-bold tracking-tight mb-1 ${card.countColor}`}>
              {card.count}
            </div>
            <p className="text-[11px] text-slate-500 leading-tight">
              {card.subtext}
            </p>
          </div>
        );
      })}
    </div>
  );
};

export default SupervisorKpiCards;
