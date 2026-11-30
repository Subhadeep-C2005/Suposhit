import React from 'react';
import { cn } from '../../utils/cn';

export const Skeleton = ({ className = '', ...props }) => {
  return (
    <div
      className={cn('animate-shimmer rounded-lg bg-slate-200/80', className)}
      aria-hidden="true"
      {...props}
    />
  );
};

export default Skeleton;
