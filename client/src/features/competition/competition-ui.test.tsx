import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { CompetitionView, CupView, RaceView, Standings } from '@ring-racers/shared';
import { scoreRace } from '@ring-racers/shared';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { GameCupHeader } from '../../components/GameCupHeader';
import { ActiveCupDashboard } from './ActiveCupDashboard';
import { competitionQuery } from './api';
import { CupPage } from './CupPages';
import { CupSetup } from './CupSetup';
import { CupParticipants } from './CupParticipants';
import { CupStatistics } from './CupStatistics';
import { RaceEditor } from './RaceEditor';
import { RaceResults } from './RaceResults';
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

describe('Ganadores P1 de la ronda', () => {
  const [first, second, third] = standings.drivers;
  const namedView = {
    ...view,
    drivers: drivers.map((driver) => ({
      ...driver,
      name:
        driver.id === second!.id ? 'Pulseman' : driver.id === third!.id ? 'Vectorman' : driver.name,
    })),
  };

  function racingRound(number: number, winners: (string | null)[] = []) {
    const saved = cup.rounds[number - 1]!;
    const races = gameCups[number - 1]!.trackIds.map((trackId, index) => {
      const driverId = winners[index];
      return {
        id: trackId,
        trackId,
        number: index + 1,
        results: driverId ? [{ driverId, position: 1, points: 25, finishOrder: index + 1 }] : [],
      };
    });
    return { ...saved, races, completed: races.every(({ results }) => results.length > 0) };
  }

  function winnerPanel(number: number) {
    return within(
      screen.getByRole('region', { name: `Ganadores P1 · Ronda ${number} · Cup ${number}` }),
    );
  }

  it('muestra el calendario de la ronda en curso y actualiza las tarjetas al guardar, corregir o retirar una llegada', () => {
    const renderCup = (rounds: CupView['rounds']) => (
      <MemoryRouter>
        <ActiveCupDashboard cup={{ ...cup, rounds }} view={namedView} />
      </MemoryRouter>
    );
    const completeFirst = racingRound(1, Array<string>(5).fill(first!.id));
    const { rerender } = render(renderCup([racingRound(1), racingRound(2)]));
    expect(winnerPanel(1).getAllByText('Pendiente')).toHaveLength(5);
    rerender(renderCup([racingRound(1, [first!.id]), racingRound(2)]));
    expect(winnerPanel(1).getAllByText('Pendiente')).toHaveLength(4);
    expect(winnerPanel(1).getByText('P1')).toBeInTheDocument();
    rerender(renderCup([completeFirst, racingRound(2, [second!.id, third!.id])]));
    expect(screen.getByText('Ronda 2').closest('li')).toHaveAttribute('aria-current', 'step');
    expect(winnerPanel(2).getAllByRole('listitem')).toHaveLength(5);
    expect(winnerPanel(2).getAllByText('Pendiente')).toHaveLength(3);
    expect(winnerPanel(2).getByRole('link', { name: 'Pulseman' })).toHaveAttribute(
      'title',
      'Pulseman',
    );
    expect(winnerPanel(2).getByRole('link', { name: 'Vectorman' })).toHaveAttribute(
      'title',
      'Vectorman',
    );
    expect(winnerPanel(2).queryByText('Piloto 1.1')).not.toBeInTheDocument();
    rerender(renderCup([completeFirst, racingRound(2, [third!.id])]));
    expect(winnerPanel(2).queryByText('Pulseman')).not.toBeInTheDocument();
    expect(winnerPanel(2).getAllByText('Pendiente')).toHaveLength(4);
    expect(winnerPanel(2).getByRole('link', { name: 'Vectorman' })).toHaveAttribute(
      'href',
      `/pilotos/${third!.id}`,
    );
  });

  it('muestra cuatro carreras en la ronda que las tiene y conserva los P1 de la quinta ronda al finalizar', () => {
    const completed = [1, 2, 3, 4, 5].map((number) =>
      racingRound(number, Array<string>(gameCups[number - 1]!.trackIds.length).fill(first!.id)),
    );
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
    const { rerender } = render(
      <MemoryRouter>
        <ActiveCupDashboard
          cup={{ ...cup, rounds: [...completed.slice(0, 3), racingRound(4), racingRound(5)] }}
          view={namedView}
        />
      </MemoryRouter>,
    );
    expect(winnerPanel(4).getAllByText('Pendiente')).toHaveLength(4);
    rerender(
      <MemoryRouter>
        <ActiveCupDashboard cup={{ ...cup, rounds: completed }} view={namedView} />
      </MemoryRouter>,
    );
    expect(winnerPanel(5).getAllByText('P1')).toHaveLength(5);
    client.setQueryData(competitionQuery.queryKey, {
      ...namedView,
      cups: [{ ...cup, status: 'FINISHED', rounds: completed }],
    });
    rerender(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={['/copas/9']}>
          <Routes>
            <Route path="/copas/:cupNumber" element={<CupPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(winnerPanel(5).getAllByText('P1')).toHaveLength(5);
  });
});

describe('Empates del editor de resultados', () => {
  const tiedView = { ...view, raceTiesEnabled: true };
  const scoredCup = { ...cup, points: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] };
  const emptyRace: RaceView = { id: 'test-race', number: 1, trackId: 'circuito', results: [] };
  const editor = (race = emptyRace) => (
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <RaceEditor race={race} cup={scoredCup} view={tiedView} onFirstSave={() => {}} />
      </MemoryRouter>
    </QueryClientProvider>
  );

  it('une y separa filas, amplía grupos y recalcula el reparto al mover un piloto libre', () => {
    render(editor());
    const firstLink = () =>
      screen.getByRole('button', { name: 'Empate entre Piloto 1.1 y Piloto 1.2' });
    const secondLink = () =>
      screen.getByRole('button', { name: 'Empate entre Piloto 1.2 y Piloto 2.1' });
    const firstRow = () =>
      within(
        screen
          .getAllByRole('listitem')
          .find((row) => row.querySelector('[aria-label="Arrastrar a Piloto 1.1"]'))!,
      );
    expect(screen.getByText('Puntos repartidos: 101')).toBeInTheDocument();
    fireEvent.click(firstLink());
    expect(firstLink()).toHaveAttribute('aria-pressed', 'true');
    expect(firstRow().getByText('1 =')).toBeInTheDocument();
    expect(firstRow().getByText('21 pts')).toBeInTheDocument();
    expect(firstRow().getByRole('button', { name: 'Arrastrar a Piloto 1.1' })).toBeDisabled();
    expect(screen.getByText('Puntos repartidos: 100')).toBeInTheDocument();
    fireEvent.click(secondLink());
    expect(firstRow().getByText('19 pts')).toBeInTheDocument();
    fireEvent.click(secondLink());
    fireEvent.click(screen.getByRole('button', { name: 'Empate entre Piloto 5.1 y Piloto 5.2' }));
    expect(screen.getByText('Puntos repartidos: 99')).toBeInTheDocument();
    expect(screen.getByText(/Puntos descartados por empate: 2/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Subir a Piloto 2.1' }));
    expect(firstLink()).toHaveAttribute('aria-pressed', 'true');
    expect(firstRow().getByText('2 =')).toBeInTheDocument();
    expect(firstRow().getByText('16 pts')).toBeInTheDocument();
    fireEvent.click(firstLink());
    expect(firstRow().getByRole('button', { name: 'Arrastrar a Piloto 1.1' })).toBeEnabled();
    expect(firstRow().getByText('18 pts')).toBeInTheDocument();
  });

  it('recupera el empate guardado y muestra ambos ganadores en una sola tarjeta', () => {
    const ids = scoredCup.entries.map(({ driverId }) => driverId);
    const { results } = scoreRace(
      [ids.slice(0, 2), ...ids.slice(2).map((id) => [id])],
      scoredCup.points,
    );
    const race = { ...emptyRace, results, discardedPoints: 1 };
    const { rerender } = render(editor(race));
    expect(
      screen.getByRole('button', { name: 'Empate entre Piloto 1.1 y Piloto 1.2' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByText('21 pts')).toHaveLength(2);
    const updated = {
      ...scoredCup,
      rounds: [{ ...scoredCup.rounds[0]!, completed: false, races: [race] }],
    };
    rerender(
      <MemoryRouter>
        <ActiveCupDashboard cup={updated} view={tiedView} />
      </MemoryRouter>,
    );
    const panel = within(screen.getByRole('region', { name: /Ganadores P1/ }));
    expect(panel.getAllByRole('listitem')).toHaveLength(1);
    expect(panel.getByText('P1 compartido')).toBeInTheDocument();
    expect(panel.getAllByRole('img')).toHaveLength(2);
    expect(panel.getByRole('link', { name: 'Piloto 1.2' })).toBeInTheDocument();
    rerender(
      <MemoryRouter>
        <ActiveCupDashboard cup={updated} view={tiedView} compact />
      </MemoryRouter>,
    );
    expect(screen.getByText('Victoria compartida')).toBeInTheDocument();
    rerender(
      <MemoryRouter>
        <RaceResults race={race} cup={updated} view={tiedView} />
      </MemoryRouter>,
    );
    expect(screen.getAllByText('1 =')).toHaveLength(2);
    expect(screen.getByText('Puntos descartados por empate: 1.')).toBeInTheDocument();
  });
});
