import { RotateCw } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { id } from '../i18n/id';

export function SkeletonBlock() {
  return (
    <div role="status" className="grid gap-3">
      <span className="sr-only">{id.common.loading}</span>
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}

export function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid gap-3">
      <Alert variant="destructive">
        <AlertDescription>{id.common.error}</AlertDescription>
      </Alert>
      <Button variant="outline" className="w-fit" onClick={onRetry}>
        <RotateCw aria-hidden="true" />
        {id.common.retry}
      </Button>
    </div>
  );
}
