import React from 'react';
import { SectionHeader } from '../ui/SectionHeader';
import { cn } from '../../utils/cn';

export const DashboardSection = ({
  title,
  subtitle,
  icon: Icon,
  action,
  children,
  className = '',
}) => {
  return (
    <section className={cn('space-y-3.5', className)}>
      <SectionHeader
        title={title}
        subtitle={subtitle}
        icon={Icon}
        action={action}
        className="mb-2"
      />
      <div>{children}</div>
    </section>
  );
};

export default DashboardSection;
