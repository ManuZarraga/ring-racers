import { useState } from 'react';
import type { CompetitionView, CupInput, CupView } from '@ring-racers/shared';
import { driversPerCup, driversPerTeam, roundsPerCup, teamsPerCup } from '@ring-racers/shared';
import { useNavigate } from 'react-router';
import { Section } from '../../components/Section';
import { useCompetitionCommand } from './api';
import { CupCalendar } from './CupCalendar';
import { activeLineup, lineupNeedsReview } from './cup-lineups';
import { person } from './labels';
import { TeamSelectionCard } from './TeamSelectionCard';
import styles from './Competition.module.scss';
import setupStyles from './CupSetup.module.scss';

type Draft = Pick<CupInput, 'name' | 'rounds'> & { teamIds: string[] };

function initialSetup(view: CompetitionView, cup?: CupView): Draft {
  const rounds = Array.from({ length: roundsPerCup }, (_, index) => ({
    gameCupId: cup
      ? (cup.rounds.find(({ number }) => number === index + 1)?.gameCupId ?? '')
      : (view.nextCup.gameCupIds[index] ?? ''),
  }));
  if (cup)
    return {
      name: cup.name,
      teamIds: [...new Set(cup.entries.map(({ teamId }) => teamId))],
      rounds,
    };
  const previous = view.cups.find((edition) => edition.status === 'FINISHED');
  const previousIds = new Set(previous?.entries.map(({ teamId }) => teamId));
  const candidates = view.teams
    .filter((team) => team.active && activeLineup(view, team.id).length === driversPerTeam)
    .sort(
      (first, second) => Number(previousIds.has(second.id)) - Number(previousIds.has(first.id)),
    );
  return {
    name: `Copa ${view.nextCup.number}`,
    teamIds: candidates.slice(0, teamsPerCup).map(({ id }) => id),
    rounds,
  };
}

export function CupSetup({ view, cup }: { view: CompetitionView; cup?: CupView }) {
  const [draft, setDraft] = useState(() => initialSetup(view, cup));
  const [reviewed, setReviewed] = useState('');
  const navigate = useNavigate();
  const command = useCompetitionCommand();
  const teams = draft.teamIds.map((teamId) => ({
    teamId,
    driverIds: activeLineup(view, teamId).map(({ id }) => id),
  }));
  const count = new Set(teams.flatMap(({ driverIds }) => driverIds)).size;
  const validTeams = teams.filter(
    ({ teamId, driverIds }) =>
      driverIds.length === driversPerTeam &&
      view.teams.some((team) => team.id === teamId && team.active),
  ).length;
  const needsReview = cup && lineupNeedsReview(view, cup);
  const signature = JSON.stringify(teams);
  const vacancies = teamsPerCup - teams.length;
  const number = cup?.number ?? view.nextCup.number;
  const participantCount = `${teams.length}/${teamsPerCup} escuderías · ${count}/${driversPerCup} pilotos`;
  const options = view.gameCups.filter(({ trackIds }) => trackIds.length > 0);
  const suggested = draft.rounds.map(({ gameCupId }) =>
    view.gameCups.find(({ id }) => id === gameCupId),
  );
  const calendarReady = suggested.every((gameCup) => gameCup?.trackIds.length);
  const needsRegeneration = cup && cup.calendarState !== 'READY' && cup.stats.totalRaces > 0;
  const canSave =
    draft.name.trim() &&
    teams.length === teamsPerCup &&
    validTeams === teamsPerCup &&
    count === driversPerCup &&
    (!needsReview || reviewed === signature) &&
    calendarReady &&
    !needsRegeneration;

  return (
    <form
      className={styles.stack}
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSave || command.isPending) return;
        command.mutate(
          {
            path: cup ? `/cups/${cup.id}` : '/cups',
            method: cup ? 'PUT' : 'POST',
            body: { name: draft.name, teams, rounds: draft.rounds },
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
      <Section title="Participantes">
        <p className={setupStyles.summary} aria-live="polite">
          <strong>{participantCount}</strong>
          {vacancies > 0 &&
            ` · ${vacancies} ${vacancies === 1 ? 'plaza disponible' : 'plazas disponibles'}`}
          {validTeams !== teams.length && ' · Revisá las alineaciones seleccionadas.'}
        </p>
        <div className={setupStyles.teamGrid}>
          {view.teams.map((team) => {
            const selected = draft.teamIds.includes(team.id);
            const roster = view.drivers.filter((driver) => driver.teamId === team.id);
            const reason = !team.active
              ? 'Escudería inactiva'
              : roster.filter(({ active }) => active).length !== driversPerTeam
                ? 'Requiere dos pilotos activos'
                : !selected && vacancies <= 0
                  ? 'Las siete plazas están ocupadas'
                  : undefined;
            return (
              <TeamSelectionCard
                key={team.id}
                team={team}
                roster={roster}
                selected={selected}
                unavailable={reason}
                onChange={(enabled) =>
                  setDraft((current) => ({
                    ...current,
                    teamIds: enabled
                      ? current.teamIds.length < teamsPerCup && !reason
                        ? [...current.teamIds, team.id]
                        : current.teamIds
                      : current.teamIds.filter((id) => id !== team.id),
                  }))
                }
              />
            );
          })}
        </div>
      </Section>
      {needsReview && (
        <div className={setupStyles.review}>
          <p>Revisá los cambios en los participantes guardados antes de iniciar la Copa.</p>
          <ul>
            {view.teams.flatMap((team) => {
              const saved = cup.entries.filter((entry) => entry.teamId === team.id);
              const current = activeLineup(view, team.id);
              if (
                !saved.length ||
                (team.active &&
                  saved.length === current.length &&
                  current.every((driver) => saved.some(({ driverId }) => driverId === driver.id)))
              )
                return [];
              return [
                <li key={team.id}>
                  {team.name} · Alineación guardada:{' '}
                  {saved.map(({ driverId }) => person(view, driverId).name).join(', ')}
                </li>,
              ];
            })}
          </ul>
          <label className={styles.compact}>
            <input
              type="checkbox"
              checked={reviewed === signature}
              onChange={(event) => setReviewed(event.target.checked ? signature : '')}
            />
            Revisé las alineaciones vigentes para guardar esta Copa.
          </label>
        </div>
      )}
      <CupCalendar
        rounds={suggested}
        options={options}
        tracks={view.tracks}
        participants={participantCount}
        onChange={(index, gameCupId) =>
          setDraft((current) => ({
            ...current,
            rounds: current.rounds.map((round, position) =>
              position === index ? { gameCupId } : round,
            ),
          }))
        }
      />
      {needsRegeneration && (
        <div className={setupStyles.review}>
          <p>
            El calendario guardado difiere del catálogo. Podés regenerarlo con las cinco Cups
            elegidas y las inscripciones ya guardadas.
          </p>
          <button
            type="button"
            className={styles.button}
            disabled={!calendarReady || command.isPending}
            onClick={() => {
              if (
                window.confirm(
                  '¿Regenerar las carreras de la Copa pendiente? Se conservarán las inscripciones guardadas.',
                )
              ) {
                command.mutate({
                  path: `/cups/${cup.id}/regenerate-calendar`,
                  method: 'POST',
                  body: { rounds: draft.rounds },
                });
              }
            }}
          >
            Regenerar calendario
          </button>
        </div>
      )}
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
