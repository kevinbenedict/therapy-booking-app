import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { id } from '../i18n/id';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6 py-10">
      <h1 className="text-2xl font-semibold">{id.notFound.title}</h1>
      <Button asChild variant="link" className="w-fit px-0">
        <Link to="/">{id.notFound.back}</Link>
      </Button>
    </main>
  );
}
