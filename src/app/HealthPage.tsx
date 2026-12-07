import { CircleCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { env } from '../lib/env';
import { id } from '../i18n/id';

export function HealthPage() {
  const t = id.health;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6 py-10">
      <h1 className="text-2xl font-semibold">{t.title}</h1>
      <p data-testid="health-status" className="flex items-center gap-2 text-lg font-medium text-primary">
        <CircleCheck aria-hidden="true" className="size-5" />
        {t.running}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-base">
        <dt className="text-muted-foreground">{t.supabase}</dt>
        <dd data-testid="health-supabase">
          {env.isSupabaseConfigured ? t.supabaseConfigured : t.supabaseMissing}
        </dd>
        <dt className="text-muted-foreground">{t.demoMode}</dt>
        <dd data-testid="health-demo">{env.demoMode ? t.on : t.off}</dd>
      </dl>
      <Button asChild variant="link" className="w-fit px-0">
        <Link to="/">{t.back}</Link>
      </Button>
    </main>
  );
}
