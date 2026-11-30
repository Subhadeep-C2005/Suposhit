import React from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';

export const Input = React.forwardRef(
  (
    {
      id,
      name,
      type = 'text',
      placeholder,
      value,
      defaultValue,
      onChange,
      disabled = false,
      readOnly = false,
      required = false,
      error,
      helperText,
      icon: Icon,
      rightIcon: RightIcon,
      rightAction,
      className = '',
      inputClassName = '',
      ...props
    },
    ref
  ) => {
    const hasError = Boolean(error);
    const helperId = id ? `${id}-helper` : undefined;

    return (
      <div className={cn('w-full space-y-1.5 text-left', className)}>
        <div className="relative flex items-center">
          {Icon && (
            <div className="absolute left-3.5 flex items-center pointer-events-none text-[#64748B]">
              <Icon className="w-4 h-4" />
            </div>
          )}

          <input
            ref={ref}
            id={id}
            name={name}
            type={type}
            value={value}
            defaultValue={defaultValue}
            onChange={onChange}
            disabled={disabled}
            readOnly={readOnly}
            required={required}
            placeholder={placeholder}
            aria-invalid={hasError ? 'true' : 'false'}
            aria-describedby={helperId}
            className={cn(
              'w-full bg-white text-[#132A1E] text-sm rounded-xl border transition-all duration-150',
              'placeholder:text-[#94A3B8] disabled:bg-[#F9FAF7] disabled:text-[#94A3B8] disabled:cursor-not-allowed',
              'min-h-[44px] px-3.5 py-2.5',
              Icon && 'pl-10',
              (RightIcon || rightAction || hasError) && 'pr-10',
              hasError
                ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/20'
                : 'border-slate-300 hover:border-slate-400 focus:border-[#167D52] focus:ring-2 focus:ring-[#167D52]/20',
              'focus:outline-none',
              inputClassName
            )}
            {...props}
          />

          {rightAction ? (
            <div className="absolute right-2.5 flex items-center">{rightAction}</div>
          ) : hasError ? (
            <div className="absolute right-3.5 flex items-center pointer-events-none text-[#DC2626]">
              <AlertCircle className="w-4 h-4" />
            </div>
          ) : RightIcon ? (
            <div className="absolute right-3.5 flex items-center pointer-events-none text-[#64748B]">
              <RightIcon className="w-4 h-4" />
            </div>
          ) : null}
        </div>

        {hasError && typeof error === 'string' ? (
          <p id={helperId} className="text-xs text-[#DC2626] font-medium flex items-center gap-1">
            <span>{error}</span>
          </p>
        ) : helperText ? (
          <p id={helperId} className="text-xs text-[#64748B]">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
