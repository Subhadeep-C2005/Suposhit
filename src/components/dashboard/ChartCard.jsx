import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../ui/Card';
import { cn } from '../../utils/cn';

export const ChartCard = ({
  title,
  description,
  badge,
  children,
  action,
  className = '',
  contentClassName = '',
}) => {
  return (
    <Card className={cn('border border-[#E8EEE6] bg-white shadow-card flex flex-col', className)}>
      <CardHeader className="flex flex-row items-start justify-between gap-3 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <CardTitle className="text-sm sm:text-base font-semibold text-[#132A1E]">
              {title}
            </CardTitle>
            {badge && <div>{badge}</div>}
          </div>
          {description && (
            <CardDescription className="text-xs text-[#64748B]">
              {description}
            </CardDescription>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </CardHeader>

      <CardContent className={cn('p-4 sm:p-5 flex-1', contentClassName)}>
        {children}
      </CardContent>
    </Card>
  );
};

export default ChartCard;
