import React from 'react';
import { cn } from '../../utils/cn';

export const Label = ({
  children,
  htmlFor,
  required = false,
  optional = false,
  className = '',
  ...props
}) => {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-semibold text-[#132A1E] tracking-tight select-none',
        className
      )}
      {...props}
    >
      <span>{children}</span>
      {required && (
        <span className="text-[#DC2626] font-bold" title="Required field" aria-hidden="true">
          *
        </span>
      )}
      {optional && (
        <span className="text-[10px] font-normal text-[#64748B] ml-0.5">(Optional)</span>
      )}
    </label>
  );
};

export default Label;
