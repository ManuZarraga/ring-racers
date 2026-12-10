import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const fetchApi = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchApi.mockReset().mockImplementation(async (path) => {
    if (path === '/api/health') return Response.json({ status: 'ok' });
    if (path === '/api/dashboard') return Response.json({ activeCup: null });
    if (path === '/api/tracks/emblematic') {
      return Response.json([{ id: 'speed-highway', name: 'Speed Highway', imagePath: null }]);
    }
    return new Response(null, { status: 404 });
  });
  vi.stubGlobal('fetch', fetchApi);
});

afterEach(() => vi.unstubAllGlobals());

function renderApp(path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Navegación del campeonato', () => {
  it('distingue una base sin copa activa de una API desconectada', async () => {
    renderApp();
    expect(await screen.findByText('API conectada')).toBeInTheDocument();
    expect(await screen.findByText('Todavía no hay una copa activa')).toBeInTheDocument();
    expect(await screen.findByText('Speed Highway')).toBeInTheDocument();
  });

  it('informa cuando la API está desconectada', async () => {
    fetchApi.mockRejectedValue(new Error('Network error'));
    renderApp();
    expect(await screen.findByText('Sin conexión')).toBeInTheDocument();
    expect(await screen.findByText('No se pudo consultar la copa en curso')).toBeInTheDocument();
    expect(screen.queryByText('Todavía no hay una copa activa')).not.toBeInTheDocument();
  });

  it('permite navegar por las nueve secciones y marca la ruta actual', async () => {
    renderApp();
    const navigation = within(screen.getByRole('navigation', { name: 'Navegación principal' }));
    expect(navigation.getAllByRole('link')).toHaveLength(9);
    const tracks = navigation.getByRole('link', { name: 'Circuitos' });
    fireEvent.click(tracks);
    expect(tracks).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: 'Circuitos', level: 1 })).toBeInTheDocument();
    expect(await screen.findByText('Speed Highway')).toBeInTheDocument();
  });

  it('ofrece retorno al inicio desde una ruta desconocida', () => {
    renderApp('/no-existe');
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
    expect(screen.getByRole('heading', { name: 'Ring Racers Championship' })).toBeInTheDocument();
  });
});
