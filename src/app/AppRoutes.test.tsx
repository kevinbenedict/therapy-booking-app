import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { id } from '../i18n/id';
import { AppRoutes } from './AppRoutes';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('AppRoutes', () => {
  it('shows the home page at /', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: id.appName })).toBeInTheDocument();
  });

  it('shows the health status at /health', () => {
    renderAt('/health');
    expect(screen.getByTestId('health-status')).toHaveTextContent(id.health.running);
  });

  it('shows a not-found page for unknown routes', () => {
    renderAt('/tidak-ada');
    expect(screen.getByRole('heading', { name: id.notFound.title })).toBeInTheDocument();
  });
});
