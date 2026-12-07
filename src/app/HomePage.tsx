import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { id } from '../i18n/id';

export function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold">{id.appName}</h1>
      <p className="text-base leading-relaxed text-muted-foreground">{id.home.subtitle}</p>
      <Button asChild size="lg" className="w-fit">
        <Link to="/health">{id.home.checkStatus}</Link>
      </Button>
    </main>
  );
}
