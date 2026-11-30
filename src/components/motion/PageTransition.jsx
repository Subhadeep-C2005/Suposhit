import React from 'react';
import { cn } from '../../utils/cn';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export const PageTransition = ({ children, className = '' }) => {
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={cn(
        'w-full',
        !prefersReduced && 'animate-fade-in',
        className
      )}
    >
      {children}
    </div>
  );
};

export default PageTransition;
