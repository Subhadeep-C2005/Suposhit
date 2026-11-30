import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import { cn } from '../../utils/cn';

export const QuickAction = ({
  title,
  description,
  icon: Icon,
  to,
  onClick,
  badge,
  variant = 'default',
  className = '',
}) => {
  const content = (
    <CardContent className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-xs',
            variant === 'primary'
              ? 'bg-[#167D52] text-white shadow-[#167D52]/20'
              : 'bg-[#EAF6F0] text-[#167D52] border border-[#9DD2BC]/60'
          )}
        >
          {Icon && <Icon className="w-5 h-5" />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-xs sm:text-sm font-semibold text-[#132A1E] group-hover:text-[#167D52] transition-colors truncate">
              {title}
            </h4>
            {badge && (
              <span className="text-[10px] font-bold text-[#167D52] bg-[#EAF6F0] px-1.5 py-0.2 rounded border border-[#9DD2BC]/40">
                {badge}
              </span>
            )}
          </div>
          {description && (
            <p className="text-[11px] text-[#64748B] truncate mt-0.5">{description}</p>
          )}
        </div>
      </div>
      <div className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-[#EAF6F0] text-slate-400 group-hover:text-[#167D52] flex items-center justify-center shrink-0 transition-colors">
        <ArrowUpRight className="w-3.5 h-3.5" />
      </div>
    </CardContent>
  );

  const wrapperClass = cn(
    'group block rounded-2xl border border-[#E8EEE6] bg-white transition-all duration-150 hover:border-[#167D52]/50 hover:shadow-card cursor-pointer',
    className
  );

  if (to) {
    return (
      <Link to={to} className={wrapperClass}>
        <Card className="border-0 shadow-none bg-transparent">{content}</Card>
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={cn(wrapperClass, 'w-full text-left')}>
      <Card className="border-0 shadow-none bg-transparent">{content}</Card>
    </button>
  );
};

export default QuickAction;
