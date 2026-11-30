import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';
import { cn } from '../../utils/cn';

const CATEGORY_STYLES = {
  primary: {
    accent: 'border-l-4 border-l-[#167D52]',
    iconBg: 'bg-[#EAF6F0] text-[#167D52] border border-[#9DD2BC]/60',
    valueText: 'text-[#167D52]',
  },
  warning: {
    accent: 'border-l-4 border-l-[#F59E0B]',
    iconBg: 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
    valueText: 'text-[#B45309]',
  },
  danger: {
    accent: 'border-l-4 border-l-[#DC2626]',
    iconBg: 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]',
    valueText: 'text-[#DC2626]',
  },
  success: {
    accent: 'border-l-4 border-l-[#16A34A]',
    iconBg: 'bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC]',
    valueText: 'text-[#15803D]',
  },
};

export const StatCard = ({
  title,
  value,
  subtitle,
  category = 'primary',
  icon: Icon,
  trend,
  className = '',
}) => {
  const styles = CATEGORY_STYLES[category] || CATEGORY_STYLES.primary;

  return (
    <Card
      hoverable
      className={cn(
        'transition-all duration-200 bg-white border border-[#E8EEE6]',
        styles.accent,
        className
      )}
    >
      <CardContent className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#64748B] tracking-tight truncate">
            {title}
          </span>
          {Icon && (
            <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs', styles.iconBg)}>
              <Icon className="w-4 h-4" />
            </div>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span className={cn('text-2xl sm:text-3xl font-bold tracking-tight', styles.valueText)}>
            {value}
          </span>
          {trend && (
            <span
              className={cn(
                'inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full',
                trend.direction === 'up'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : trend.direction === 'down'
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'bg-slate-100 text-slate-700'
              )}
            >
              {trend.direction === 'up' ? (
                <TrendingUp className="w-3 h-3" />
              ) : trend.direction === 'down' ? (
                <TrendingDown className="w-3 h-3" />
              ) : (
                <Minus className="w-3 h-3" />
              )}
              <span>{trend.label}</span>
            </span>
          )}
        </div>

        {subtitle && (
          <p className="text-[11px] text-[#64748B] pt-0.5 border-t border-[#F0F4EE] truncate">
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default StatCard;
