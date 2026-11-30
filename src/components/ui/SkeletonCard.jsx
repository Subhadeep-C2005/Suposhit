import React from 'react';
import { Card, CardHeader, CardContent } from './Card';
import { Skeleton } from './Skeleton';

export const SkeletonCard = ({ rows = 3, hasHeader = true, className = '' }) => {
  return (
    <Card className={className}>
      {hasHeader && (
        <CardHeader className="space-y-2">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-3 w-1/2" />
        </CardHeader>
      )}
      <CardContent className="space-y-3">
        <Skeleton className="h-6 w-1/4" />
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-3 w-full" />
        ))}
      </CardContent>
    </Card>
  );
};

export default SkeletonCard;
