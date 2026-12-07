import { Link } from 'react-router-dom';
import { id } from '../i18n/id';

export function HomePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-10">
      <h1 className="text-3xl font-semibold">{id.appName}</h1>
      <p className="text-base leading-relaxed text-ink/80">{id.home.subtitle}</p>
      <Link
        to="/health"
        className="inline-flex min-h-11 w-fit items-center rounded-lg bg-brand px-5 font-medium text-white hover:bg-brand-dark"
      >
        {id.home.checkStatus}
      </Link>
    </main>
  );
}
