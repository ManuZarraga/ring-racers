import { useState } from 'react';
import type { CompetitionView, CupInput, CupView } from '@ring-racers/shared';
import { roundsPerCup } from '@ring-racers/shared';
import { useNavigate } from 'react-router';
import { Section } from '../../components/Section';
import { useCompetitionCommand } from './api';
import { person } from './labels';
import styles from './Competition.module.scss';

function initialSetup(view: CompetitionView, cup?: CupView): CupInput {
  if (cup)
    return {
      name: cup.name,
      teams: [...new Set(cup.entries.map((entry) => entry.teamId))].map((teamId) => ({
        teamId,
        driverIds: cup.entries
          .filter((entry) => entry.teamId === teamId)
          .map((entry) => entry.driverId),
      })),
      rounds: cup.rounds.map((round) => ({
        gameCupId: round.gameCupId ?? '',
        trackIds: round.races.map((race) => race.trackId),
      })),
    };
  const previous = view.cups.find((edition) => edition.status === 'FINISHED');
  const previousIds = new Set(previous?.entries.map((entry) => entry.teamId));
  const candidates = view.teams
    .filter(
      (team) =>
        team.active && view.drivers.some((driver) => driver.active && driver.teamId === team.id),
    )
    .sort(
      (first, second) => Number(previousIds.has(second.id)) - Number(previousIds.has(first.id)),
    );
  return {
    name: `Copa ${view.nextCup.number}`,
    teams: candidates.slice(0, 7).map((team) => ({
      teamId: team.id,
      driverIds: view.drivers
        .filter((driver) => driver.active && driver.teamId === team.id)
        .map((driver) => driver.id),
    })),
    rounds: view.nextCup.gameCupIds.map((gameCupId) => ({ gameCupId, trackIds: [] })),
  };
}

export function CupSetup({ view, cup }: { view: CompetitionView; cup?: CupView }) {
  const [draft, setDraft] = useState(() => initialSetup(view, cup));
  const navigate = useNavigate();
  const command = useCompetitionCommand();
  const assigned = new Set(draft.teams.flatMap((team) => team.driverIds));
  const number = cup?.number ?? view.nextCup.number;
  const canSave =
    draft.name.trim() &&
    draft.teams.length > 0 &&
    draft.teams.every(({ driverIds }) => driverIds.length > 0) &&
    draft.rounds.length === roundsPerCup &&
    draft.rounds.every((round) => round.gameCupId && round.trackIds.every(Boolean));

  function editRound(index: number, patch: Partial<CupInput['rounds'][number]>) {
    setDraft((current) => ({
      ...current,
      rounds: current.rounds.map((round, position) =>
        position === index ? { ...round, ...patch } : round,
      ),
    }));
  }

  return (
    <form
      className={styles.stack}
      onSubmit={(event) => {
        event.preventDefault();
        command.mutate(
          {
            path: cup ? `/cups/${cup.id}` : '/cups',
            method: cup ? 'PUT' : 'POST',
            body: draft,
          },
          {
            onSuccess: ({ number: savedNumber }) =>
              navigate(`/administracion/${savedNumber ?? number}`),
          },
        );
      }}
    >
      <label className={styles.field}>
        Nombre de la Copa
        <input
          value={draft.name}
          required
          maxLength={100}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
        />
      </label>
      <Section
        title={`Participantes · ${draft.teams.length} escuderías y ${assigned.size} pilotos`}
      >
        <div className={styles.cards}>
          {view.teams
            .filter((team) => team.active || draft.teams.some((entry) => entry.teamId === team.id))
            .map((team) => {
              const selected = draft.teams.find((entry) => entry.teamId === team.id);
              function updateDrivers(driverIds: string[]) {
                setDraft((current) => ({
                  ...current,
                  teams: current.teams.map((entry) =>
                    entry.teamId === team.id ? { ...entry, driverIds } : entry,
                  ),
                }));
              }
              return (
                <div className={styles.panel} key={team.id}>
                  <label className={styles.compact}>
                    <input
                      type="checkbox"
                      checked={Boolean(selected)}
                      disabled={!team.active && !selected}
                      onChange={(event) => {
                        const enabled = event.target.checked;
                        setDraft((current) => ({
                          ...current,
                          teams: enabled
                            ? [
                                ...current.teams,
                                {
                                  teamId: team.id,
                                  driverIds: view.drivers
                                    .filter(
                                      (driver) =>
                                        driver.active &&
                                        driver.teamId === team.id &&
                                        !assigned.has(driver.id),
                                    )
                                    .map((driver) => driver.id),
                                },
                              ]
                            : current.teams.filter((entry) => entry.teamId !== team.id),
                        }));
                      }}
                    />
                    {team.name}
                    {!team.active && ' · Inactiva'}
                  </label>
                  {selected && (
                    <ul className={styles.people}>
                      {selected.driverIds.map((driverId) => (
                        <li className={styles.bar} key={driverId}>
                          {person(view, driverId).name}
                          <button
                            className={styles.button}
                            type="button"
                            aria-label={`Quitar a ${person(view, driverId).name} de ${team.name}`}
                            onClick={() =>
                              updateDrivers(selected.driverIds.filter((id) => id !== driverId))
                            }
                          >
                            Quitar
                          </button>
                        </li>
                      ))}
                      <li>
                        <label className={styles.field}>
                          Añadir piloto a {team.name}
                          <select
                            value=""
                            onChange={(event) =>
                              event.target.value &&
                              updateDrivers([...selected.driverIds, event.target.value])
                            }
                          >
                            <option value="">Seleccionar</option>
                            {view.drivers
                              .filter((driver) => driver.active && !assigned.has(driver.id))
                              .map((driver) => (
                                <option key={driver.id} value={driver.id}>
                                  {driver.name}
                                </option>
                              ))}
                          </select>
                        </label>
                      </li>
                    </ul>
                  )}
                </div>
              );
            })}
        </div>
      </Section>
      <Section title="Calendario">
        <div className={styles.panel}>
          <p className={styles.muted}>
            Elegí las Cups del juego y configurá las carreras en orden. Podés guardar rondas sin
            carreras y completarlas antes de iniciar.
          </p>
          <div className={styles.stack}>
            {draft.rounds.map((round, index) => (
              <fieldset className={styles.panel} key={index}>
                <legend>Ronda {index + 1}</legend>
                <div className={styles.stack}>
                  <label className={styles.field}>
                    Cup del juego
                    <select
                      value={round.gameCupId}
                      onChange={(event) => editRound(index, { gameCupId: event.target.value })}
                    >
                      <option value="">Seleccionar</option>
                      {view.gameCups.map((gameCup) => (
                        <option key={gameCup.id} value={gameCup.id}>
                          {gameCup.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {round.trackIds.map((trackId, race) => (
                    <div className={styles.bar} key={race}>
                      <label className={styles.field}>
                        Circuito de la carrera {race + 1}
                        <select
                          required
                          value={trackId}
                          onChange={(event) =>
                            editRound(index, {
                              trackIds: round.trackIds.map((id, slot) =>
                                slot === race ? event.target.value : id,
                              ),
                            })
                          }
                        >
                          <option value="">Seleccionar</option>
                          {view.tracks.map((track) => (
                            <option key={track.id} value={track.id}>
                              {track.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <button
                        className={styles.button}
                        type="button"
                        onClick={() =>
                          editRound(index, {
                            trackIds: round.trackIds.filter((_, slot) => slot !== race),
                          })
                        }
                      >
                        Quitar carrera {race + 1}
                      </button>
                    </div>
                  ))}
                  <div className={styles.actions}>
                    <button
                      className={styles.button}
                      type="button"
                      onClick={() => editRound(index, { trackIds: [...round.trackIds, ''] })}
                    >
                      Añadir carrera
                    </button>
                  </div>
                </div>
              </fieldset>
            ))}
          </div>
        </div>
      </Section>
      {command.error && (
        <p role="alert" className={styles.notice}>
          {command.error.message}
        </p>
      )}
      <div>
        <button
          type="submit"
          className={styles.button}
          data-primary="true"
          disabled={!canSave || command.isPending}
        >
          Guardar Copa pendiente
        </button>
      </div>
    </form>
  );
}
