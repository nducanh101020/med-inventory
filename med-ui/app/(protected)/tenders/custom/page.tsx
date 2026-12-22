'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { TendersWorkspace } from '@/components/tenders/tenders-workspace';
import { Skeleton } from '@/components/ui/skeleton';

function CustomTenderContent() {
  const searchParams = useSearchParams();
  const sourceId = searchParams.get('source')?.trim() || null;

  return (
    <TendersWorkspace
      key={sourceId ?? 'missing'}
      variant="custom"
      sourceId={sourceId}
    />
  );
}

function CustomTenderFallback() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

export default function CustomTenderPage() {
  return (
    <Suspense fallback={<CustomTenderFallback />}>
      <CustomTenderContent />
    </Suspense>
  );
}
