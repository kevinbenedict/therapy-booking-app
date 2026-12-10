import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type PageShellProps = {
  title: string;
  description?: string;
  backTo: string;
  backLabel: string;
  className?: string;
  children: ReactNode;
};

export function PageShell(props: PageShellProps) {
  return (
    <main className={cn('mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 py-6', props.className)}>
      <Button asChild variant="ghost" className="w-fit">
        <Link to={props.backTo}>
          <ChevronLeft aria-hidden="true" />
          {props.backLabel}
        </Link>
      </Button>
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{props.title}</h1>
        {props.description ? <p className="text-muted-foreground">{props.description}</p> : null}
      </header>
      {props.children}
    </main>
  );
}
