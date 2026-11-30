import React from 'react';
import { cn } from '../../utils/cn';

const BADGE_VARIANTS = {
  primary: 'bg-[#EAF6F0] text-[#167D52] border-[#9DD2BC]/60',
  success: 'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC]',
  warning: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]',
  danger: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  info: 'bg-[#E0F2FE] text-[#0369A1] border-[#BAE6FD]',
  neutral: 'bg-[#F1F5F0] text-[#334A3E] border-[#E2E8F0]',
};

const SIZES = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
};

export const Badge = ({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  icon: Icon,
  dot = false,
  ...props
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full font-medium border tracking-wide select-none',
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.primary,
        SIZES[size] || SIZES.md,
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full shrink-0',
            variant === 'primary' && 'bg-[#167D52]',
            variant === 'success' && 'bg-[#15803D]',
            variant === 'warning' && 'bg-[#B45309]',
            variant === 'danger' && 'bg-[#DC2626]',
            variant === 'info' && 'bg-[#0284C7]',
            variant === 'neutral' && 'bg-slate-400'
          )}
        />
      )}
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
      <span>{children}</span>
    </span>
  );
};

export default Badge;
