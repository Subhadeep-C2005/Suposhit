import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const SIZES = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-4 h-4',
  md: 'w-6 h-6',
  lg: 'w-9 h-9',
};

export const LoadingSpinner = ({
  size = 'md',
  className = '',
  label = 'Loading...',
  fullScreen = false,
  inline = false,
}) => {
  const content = (
    <div
      className={cn(
        'flex items-center justify-center gap-2.5 text-[#64748B] select-none',
        inline ? 'inline-flex' : 'flex',
        className
      )}
      role="status"
      aria-live="polite"
    >
      <Loader2
        className={cn('animate-spin text-[#167D52]', SIZES[size] || SIZES.md)}
        aria-hidden="true"
      />
      {label && <span className="text-xs font-medium text-[#334A3E]">{label}</span>}
      <span className="sr-only">{label || 'Loading content'}</span>
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F5F7F2]/80 backdrop-blur-sm">
        <div className="bg-white p-6 rounded-2xl shadow-xl border border-[#EBF0EA] flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#167D52]" />
          <p className="text-sm font-semibold text-[#132A1E]">{label}</p>
        </div>
      </div>
    );
  }

  return content;
};

export default LoadingSpinner;
