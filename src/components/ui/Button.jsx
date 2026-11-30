import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const VARIANTS = {
  primary:
    'bg-[#167D52] text-white hover:bg-[#126642] active:bg-[#0D4E33] shadow-sm hover:shadow focus-visible:ring-[#167D52]',
  secondary:
    'bg-[#EAF6F0] text-[#167D52] hover:bg-[#D6EFE2] active:bg-[#BEE5D1] border border-[#9DD2BC]/40 focus-visible:ring-[#167D52]',
  outline:
    'bg-white text-[#132A1E] border border-slate-300 hover:border-[#167D52] hover:bg-[#F5F7F2] active:bg-slate-100 focus-visible:ring-[#167D52]',
  'outline-inverted':
    'bg-white/10 text-white border border-white/35 hover:bg-white/20 active:bg-white/25 focus-visible:ring-white',
  danger:
    'bg-[#DC2626] text-white hover:bg-[#B91C1C] active:bg-[#991B1B] shadow-sm focus-visible:ring-[#DC2626]',
  ghost:
    'bg-transparent text-[#334A3E] hover:bg-[#EAF6F0] hover:text-[#167D52] focus-visible:ring-[#167D52]',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-xs rounded-lg min-h-[36px]',
  md: 'px-4 py-2.5 text-sm rounded-xl min-h-[44px]',
  lg: 'px-6 py-3.5 text-base rounded-xl min-h-[48px]',
};

export const Button = React.forwardRef(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      className = '',
      disabled = false,
      isLoading = false,
      type = 'button',
      icon: Icon,
      rightIcon: RightIcon,
      fullWidth = false,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
          'disabled:opacity-55 disabled:pointer-events-none disabled:shadow-none cursor-pointer select-none',
          fullWidth && 'w-full',
          VARIANTS[variant] || VARIANTS.primary,
          SIZES[size] || SIZES.md,
          className
        )}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0 text-current" />
        ) : Icon ? (
          <Icon className="w-4 h-4 shrink-0" />
        ) : null}
        <span>{children}</span>
        {!isLoading && RightIcon ? <RightIcon className="w-4 h-4 shrink-0" /> : null}
      </button>
    );
  }
);

Button.displayName = 'Button';

export default Button;
