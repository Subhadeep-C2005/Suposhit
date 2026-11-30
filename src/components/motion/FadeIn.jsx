import React from 'react';
import { cn } from '../../utils/cn';
import { useReducedMotion } from '../../hooks/useReducedMotion';

export const FadeIn = ({
  children,
  delay = 0,
  direction = 'up', // 'up' | 'down' | 'none'
  className = '',
  as: Component = 'div',
  ...props
}) => {
  const prefersReduced = useReducedMotion();

  const animationClass = prefersReduced
    ? ''
    : direction === 'up'
    ? 'animate-slide-up'
    : direction === 'down'
    ? 'animate-slide-down'
    : 'animate-fade-in';

  const style = !prefersReduced && delay > 0 ? { animationDelay: `${delay}ms` } : undefined;

  return (
    <Component className={cn(animationClass, className)} style={style} {...props}>
      {children}
    </Component>
  );
};

export default FadeIn;
