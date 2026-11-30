import React from 'react';
import { cn } from '../../utils/cn';

export const Card = ({ children, className = '', hoverable = false, ...props }) => {
  return (
    <div
      className={cn(
        'bg-white rounded-2xl border border-[#E8EEE6] shadow-[0_1px_3px_0_rgba(19,42,30,0.05),0_1px_2px_-1px_rgba(19,42,30,0.03)] overflow-hidden transition-all duration-200',
        hoverable &&
          'hover:shadow-[0_10px_25px_-5px_rgba(22,125,82,0.1),0_8px_10px_-6px_rgba(19,42,30,0.04)] hover:-translate-y-0.5 hover:border-[#167D52]/40',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({ children, className = '', ...props }) => {
  return (
    <div className={cn('p-5 sm:p-6 border-b border-[#F0F4EE]', className)} {...props}>
      {children}
    </div>
  );
};

export const CardTitle = ({ children, className = '', as = 'h3', ...props }) => {
  const Component = as;
  return (
    <Component
      className={cn('text-base sm:text-lg font-semibold text-[#132A1E] tracking-tight', className)}
      {...props}
    >
      {children}
    </Component>
  );
};

export const CardDescription = ({ children, className = '', ...props }) => {
  return (
    <p className={cn('text-xs sm:text-sm text-[#64748B] mt-1 leading-relaxed', className)} {...props}>
      {children}
    </p>
  );
};

export const CardContent = ({ children, className = '', ...props }) => {
  return (
    <div className={cn('p-5 sm:p-6', className)} {...props}>
      {children}
    </div>
  );
};

export const CardFooter = ({ children, className = '', ...props }) => {
  return (
    <div
      className={cn('p-4 sm:p-5 border-t border-[#F0F4EE] bg-[#F9FAF7]/70', className)}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
