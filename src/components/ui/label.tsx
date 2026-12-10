// Hand-written stand-in for shadcn's Label (a plain <label>, no Radix dependency).
// Replace via `npx shadcn@latest add label --overwrite` if you prefer the official one.
import * as React from 'react';
import { cn } from '@/lib/utils';

function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return (
    <label
      data-slot="label"
      className={cn('flex items-center gap-2 text-sm leading-none font-medium select-none', className)}
      {...props}
    />
  );
}

export { Label };
