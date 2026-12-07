import { Link } from 'react-router-dom';
import { id } from '../i18n/id';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-6 py-10">
      <h1 className="text-2xl font-semibold">{id.notFound.title}</h1>
      <Link to="/" className="inline-flex min-h-11 w-fit items-center font-medium text-brand underline">
        {id.notFound.back}
      </Link>
    </main>
  );
}
