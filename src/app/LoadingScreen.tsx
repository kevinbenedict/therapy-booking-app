import { LoaderCircle } from 'lucide-react';
import { id } from '../i18n/id';

export function LoadingScreen() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center justify-center gap-2 px-6">
      <p role="status" className="flex items-center gap-2 text-muted-foreground">
        <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
        {id.common.loading}
      </p>
    </main>
  );
}
