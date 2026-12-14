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
    if (path === '/api/drivers') {
      return Response.json([
        {
          id: 'sonic',
          name: 'Sonic',
          iconPath: null,
          portraitPath: '/assets/characters/portraits/sonic.png',
          rankingIconPath: '/assets/characters/ranking/sonic.png',
          minimapIconPath: '/assets/characters/minimap/sonic.png',
        },
      ]);
    }
    if (path === '/api/tracks/emblematic') {
      return Response.json([{ id: 'speed-highway', name: 'Speed Highway', imagePath: null }]);
    }
    if (path === '/api/competition') {
      return Response.json({
        drivers: [],
        teams: [],
        tracks: [],
        gameCups: [],
        cups: [],
        awards: [],
        nextCup: { number: 1, gameCupIds: [] },
        emblematicAdminEnabled: true,
        emblematicTracks: [
          {
            id: 'speed-highway',
            name: 'Speed Highway',
            imagePath: null,
            active: true,
            sortOrder: 0,
          },
          {
            id: 'retired',
            name: 'Circuito retirado',
            imagePath: null,
            active: false,
            sortOrder: 10,
          },
        ],
      });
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

  it('permite navegar por las diez secciones y marca la ruta actual', async () => {
    renderApp();
    const navigation = within(screen.getByRole('navigation', { name: 'Navegación principal' }));
    expect(navigation.getAllByRole('link')).toHaveLength(10);
    const tracks = navigation.getByRole('link', { name: 'Circuitos' });
    fireEvent.click(tracks);
    expect(tracks).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('heading', { name: 'Circuitos', level: 1 })).toBeInTheDocument();
    expect(await screen.findByText('Speed Highway')).toBeInTheDocument();
    expect(screen.getByText('Circuito retirado')).toBeInTheDocument();
    expect(screen.getAllByText('Sin ganadores registrados')).toHaveLength(2);
  });

  it('presenta los nueve artículos, la escala y el reparto reglamentario de los empates', async () => {
    renderApp();
    fireEvent.click(screen.getByRole('link', { name: 'Reglamento' }));
    expect(screen.getByRole('heading', { name: 'Reglamento', level: 1 })).toBeInTheDocument();
    await screen.findByRole('heading', { name: /Artículo 1/ });
    expect(screen.getAllByRole('heading', { name: /^Artículo \d/ })).toHaveLength(9);
    const table = within(screen.getAllByRole('table')[0]!);
    expect(table.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      '25',
      '18',
      '15',
      '12',
      '10',
      '8',
      '6',
      '4',
      '2',
      '1',
      '0',
    ]);
    const ties = within(screen.getByRole('region', { name: /^Artículo 9/ }));
    expect(ties.getByRole('row', { name: /P1-P2 .* 21/ })).toBeInTheDocument();
    const circuits = within(screen.getByRole('region', { name: /^Artículo 7/ }));
    expect(await circuits.findByText('Speed Highway')).toBeInTheDocument();
    expect(circuits.queryByText('Blue Mountain Zone 2')).not.toBeInTheDocument();
  });

  it('ofrece retorno al inicio desde una ruta desconocida', () => {
    renderApp('/no-existe');
    expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));
    expect(screen.getByRole('heading', { name: 'Ring Racers Championship' })).toBeInTheDocument();
  });

  it('muestra el retrato en el catálogo y abre la ficha con los tres recursos', async () => {
    const { container } = renderApp('/pilotos');
    const card = await screen.findByRole('link', { name: 'Sonic' });
    expect(card.querySelector('img')).toHaveAttribute(
      'src',
      '/assets/characters/portraits/sonic.png',
    );
    fireEvent.click(card);
    expect(await screen.findByRole('heading', { name: 'Sonic', level: 1 })).toBeInTheDocument();
    expect(
      Array.from(container.querySelectorAll('main img'), (image) => image.getAttribute('src')),
    ).toEqual([
      '/assets/characters/portraits/sonic.png',
      '/assets/characters/ranking/sonic.png',
      '/assets/characters/minimap/sonic.png',
    ]);
  });
});
