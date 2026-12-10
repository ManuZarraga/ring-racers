import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { CompetitionView, CupView, Standings } from '@ring-racers/shared';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { GameCupHeader } from '../../components/GameCupHeader';
import { ActiveCupDashboard } from './ActiveCupDashboard';
import { CupSetup } from './CupSetup';
import { CupParticipants } from './CupParticipants';
import { CupStatistics } from './CupStatistics';
import { standingComparison } from './standing-cuts';
import { StandingsTables } from './StandingsTables';

const teams = Array.from({ length: 8 }, (_, index) => ({
  id: `team-${index}`,
  name: `Escudería ${index + 1}`,
  active: true,
  logoPath: null,
}));
const drivers = teams.flatMap(({ id }, index) =>
  [0, 1].map((slot) => ({
    id: `${id}-${slot}`,
    name: `Piloto ${index + 1}.${slot + 1}`,
    teamId: id,
    active: true,
    iconPath: null,
    portraitPath: null,
    rankingIconPath: null,
    minimapIconPath: '/assets/minimap.png',
  })),
);
const gameCups = Array.from({ length: 5 }, (_, index) => ({
  id: `round-${index}`,
  name: `Cup ${index + 1}`,
  imagePath: null,
  headerPath: `/assets/cups/headers/cup-${index}.png`,
  trackIds: Array.from({ length: index === 3 ? 4 : 5 }, (_, race) => `track-${index}-${race}`),
}));
const view: CompetitionView = {
  teams,
  drivers,
  gameCups,
  tracks: [],
  awards: [],
  cups: [],
  nextCup: { number: 9, gameCupIds: gameCups.map(({ id }) => id) },
};
const standings: Standings = {
  drivers: drivers.slice(0, 14).map(({ id, teamId }, index) => ({
    id,
    teamId,
    position: index + 1,
    points: 40 - index,
    tied: false,
  })),
  teams: teams.slice(0, 7).map(({ id }, index) => ({
    id,
    position: index + 1,
    points: 72 - index,
    tied: false,
  })),
};
const cup: CupView = {
  id: 'cup',
  name: 'Copa 9',
  number: 9,
  status: 'IN_PROGRESS',
  archive: false,
  points: [],
  entries: standings.drivers.map(({ id, teamId }) => ({ driverId: id, teamId })),
  standings,
  cuts: [],
  rounds: gameCups.map(({ id, name }, index) => ({
    number: index + 1,
    gameCupId: id,
    name,
    races: [],
    scores: [],
    winners: [],
    completed: index === 0,
  })),
  stats: {
    driverWins: {},
    driverRacePodiums: {},
    teamWins: {},
    doubles: {},
    completedRaces: 1,
    totalRaces: 5,
  },
};

describe('Recursos gráficos de una edición', () => {
  it('muestra logos y minimapas de las inscripciones aunque cambie la alineación vigente', () => {
    const archived = { ...cup, archive: true, status: 'FINISHED' as const };
    const catalog: CompetitionView = {
      ...view,
      teams: teams.map((team) => ({ ...team, logoPath: `/assets/teams/${team.id}.png` })),
      drivers: drivers.map((driver) => ({ ...driver, teamId: 'team-7' })),
    };
    render(
      <MemoryRouter>
        <CupParticipants cup={archived} view={catalog} />
      </MemoryRouter>,
    );

    const participants = within(
      screen.getByRole('region', { name: 'Participantes · 7 escuderías · 14 pilotos' }),
    );
    const rows = participants.getAllByRole('listitem');
    expect(rows).toHaveLength(7);
    const firstTeam = within(rows[0]!);
    expect(firstTeam.getByRole('link', { name: 'Escudería 1' })).toHaveAttribute(
      'href',
      '/escuderias/team-0',
    );
    const pilot = firstTeam.getByRole('link', { name: 'Piloto 1.1' });
    expect(pilot).toHaveAttribute('href', '/pilotos/team-0-0');
    expect(pilot.querySelector('[data-variant="minimap"] img')).toHaveAttribute(
      'src',
      '/assets/minimap.png',
    );
    expect(participants.queryByRole('tooltip')).not.toBeInTheDocument();
    fireEvent.focus(pilot);
    expect(participants.getByRole('tooltip')).toHaveTextContent('Piloto 1.1');
    fireEvent.keyDown(pilot, { key: 'Escape' });
    expect(participants.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('mantiene cuatro columnas y añade la imagen en la celda enlazada de cada participante', () => {
    const archive = {
      ...cup,
      archive: true,
      stats: {
        ...cup.stats,
        driverWins: { 'team-0-0': 2 },
        doubles: { 'team-0': 1 },
      },
    };
    render(
      <MemoryRouter>
        <CupStatistics
          cup={archive}
          view={{
            ...view,
            teams: teams.map((team) => ({ ...team, logoPath: '/assets/logo.png' })),
            drivers: drivers.map((driver, index) =>
              index === 1
                ? { ...driver, rankingIconPath: '/assets/ranking.png', minimapIconPath: null }
                : driver,
            ),
          }}
        />
      </MemoryRouter>,
    );
    const pilot = screen.getByRole('link', { name: 'Piloto 1.1' });
    expect(pilot.querySelector('[data-variant="minimap"] img')).toHaveAttribute(
      'src',
      '/assets/minimap.png',
    );
    const noMinimap = screen.getByRole('link', { name: 'Piloto 1.2' });
    expect(noMinimap.querySelector('img')).toBeNull();
    const constructor = screen.getByRole('link', { name: 'Escudería 1' });
    expect(constructor.querySelector('img')).toHaveAttribute('src', '/assets/logo.png');
    expect(constructor).toHaveAttribute('href', '/escuderias/team-0');
    expect(Array.from(pilot.closest('tr')!.cells, ({ textContent }) => textContent)).toEqual([
      'Piloto 1.1',
      '2',
      '—',
      '40',
    ]);
    expect(Array.from(constructor.closest('tr')!.cells, ({ textContent }) => textContent)).toEqual([
      'Escudería 1',
      '—',
      '1',
      '72',
    ]);
  });
});

describe('Controles de participantes', () => {
  it('exige siete plazas, libera una al desmarcar y conserva los minimapas visibles', () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <CupSetup view={view} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const selected = screen.getByRole('checkbox', { name: 'Escudería 1' });
    const reserve = screen.getByRole('checkbox', { name: 'Escudería 8' });
    const save = screen.getByRole('button', { name: 'Guardar Copa pendiente' });
    expect(reserve).toBeDisabled();
    expect(
      screen.getByText('Piloto 8.1').previousElementSibling?.querySelector('img'),
    ).toHaveAttribute('src', '/assets/minimap.png');
    expect(screen.queryByRole('button', { name: /quitar piloto/i })).not.toBeInTheDocument();
    fireEvent.click(selected);
    expect(screen.getAllByText(/6\/7 escuderías · 12\/14 pilotos/)).toHaveLength(2);
    expect(save).toBeDisabled();
    fireEvent.click(reserve);
    expect(screen.getAllByText('7/7 escuderías · 14/14 pilotos')).toHaveLength(2);
    expect(save).toBeEnabled();
    expect(selected).toBeDisabled();
  });

  it('solicita revisar el cambio de pilotos de una Copa pendiente antes de volver a guardarla', () => {
    const first = drivers[0]!;
    const reserve = drivers[14]!;
    const updated = drivers.map((driver) => {
      if (driver.id === first.id) return { ...driver, teamId: reserve.teamId };
      if (driver.id === reserve.id) return { ...driver, teamId: first.teamId };
      return driver;
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <CupSetup
            view={{ ...view, drivers: updated }}
            cup={{ ...cup, status: 'PENDING', calendarState: 'READY' }}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const save = screen.getByRole('button', { name: 'Guardar Copa pendiente' });
    expect(save).toBeDisabled();
    expect(screen.getByText(/alineación guardada: Piloto 1\.1, Piloto 1\.2/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: /revisé las alineaciones vigentes/i }));
    expect(save).toBeEnabled();
  });

  it('muestra las cinco Cups, permite cambiarlas y recalcula el total sin un editor de carreras', () => {
    const { container } = render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <CupSetup view={view} />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const calendar = within(screen.getByRole('region', { name: 'Calendario' }));
    expect(calendar.getByText('5 rondas · 24 carreras')).toBeInTheDocument();
    expect(calendar.getAllByRole('img')).toHaveLength(5);
    expect(
      calendar.queryByRole('button', { name: /añadir|quitar carrera/i }),
    ).not.toBeInTheDocument();
    const modal = container.querySelector('dialog')!;
    modal.showModal = () => modal.setAttribute('open', '');
    modal.close = () => modal.removeAttribute('open');
    fireEvent.click(calendar.getByRole('button', { name: /Cambiar Cup de la ronda 4/ }));
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Cup 2 · 5 carreras' }),
    );
    expect(calendar.getByText('5 rondas · 25 carreras')).toBeInTheDocument();
    expect(
      calendar.getByRole('button', { name: 'Cambiar Cup de la ronda 4: Cup 2' }),
    ).toBeInTheDocument();
    expect(container.querySelector('dialog')).not.toHaveAttribute('open');
    expect(container.querySelector('details')).not.toHaveAttribute('open');
  });

  it('usa el nombre como alternativa textual si el header no está disponible', () => {
    const gameCup = gameCups[0]!;
    const { rerender } = render(<GameCupHeader gameCup={gameCup} />);
    const image = screen.getByRole('img', { name: gameCup.name });
    expect(image).toHaveAttribute('src', gameCup.headerPath);
    fireEvent.error(image);
    expect(screen.getByText(gameCup.name)).toBeInTheDocument();
    rerender(<GameCupHeader gameCup={gameCups[1]!} />);
    expect(screen.getByRole('img', { name: gameCups[1]!.name })).toBeInTheDocument();
  });
});

describe('Clasificaciones y seguimiento', () => {
  it('distingue cortes de carrera y de ronda, y conserva el rango común en un empate', () => {
    const leader = standings.drivers[0]!;
    const runner = standings.drivers[1]!;
    const third = standings.drivers[2]!;
    const previous = { ...standings, round: 1, race: 2 };
    const current = {
      ...standings,
      round: 2,
      race: 1,
      drivers: [
        { ...runner, position: 1, tied: true },
        { ...leader, tied: true },
        { ...third, position: 4 },
      ],
    };
    const cuts = [previous, { ...previous, race: null }, current];
    expect(standingComparison({ ...cup, cuts }, current)).toEqual({ kind: 'race', previous });
    expect(standingComparison({ ...cup, cuts }, { ...current, race: null })).toEqual({
      kind: 'round',
      previous: { ...previous, race: null },
    });
    expect(standingComparison({ ...cup, cuts }, previous).previous).toBeUndefined();
    expect(
      standingComparison({
        ...cup,
        status: 'FINISHED',
        cuts: [
          { ...previous, round: 4, race: null },
          { ...previous, round: 5, race: null },
        ],
      }).previous?.round,
    ).toBe(4);
    render(
      <MemoryRouter>
        <StandingsTables
          view={view}
          standings={current}
          comparison={standingComparison({ ...cup, cuts })}
        />
      </MemoryRouter>,
    );
    const table = within(screen.getAllByRole('table')[0]!);
    expect(table.getAllByLabelText('Posición 1, empate')).toHaveLength(2);
    expect(table.getByRole('img', { name: 'Ganó 1 posición' })).toBeInTheDocument();
    expect(table.getByRole('img', { name: 'Perdió 1 posición' })).toBeInTheDocument();
    expect(table.getByRole('img', { name: 'Sin cambios' })).toBeInTheDocument();
  });

  it('muestra cinco filas en Inicio y las catorce y siete en la Copa en curso', () => {
    const { rerender } = render(
      <MemoryRouter>
        <ActiveCupDashboard view={view} cup={cup} compact />
      </MemoryRouter>,
    );
    expect(
      screen.getAllByRole('table').map((table) => within(table).getAllByRole('row').length),
    ).toEqual([6, 6]);
    expect(screen.getByText('1 de 5 rondas completadas')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Ver clasificación completa' })).toHaveLength(2);
    rerender(
      <MemoryRouter>
        <ActiveCupDashboard view={view} cup={cup} />
      </MemoryRouter>,
    );
    expect(
      screen.getAllByRole('table').map((table) => within(table).getAllByRole('row').length),
    ).toEqual([15, 8]);
    expect(screen.getByRole('img', { name: 'Cup 2' }).closest('li')).toHaveAttribute(
      'aria-current',
      'step',
    );
  });
});
