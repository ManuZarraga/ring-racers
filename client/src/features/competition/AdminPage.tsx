import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import type { CompetitionView, CupView } from '@ring-racers/shared';
import { ActionLink } from '../../components/ActionLink';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { SectionPage } from '../../pages/SectionPage';
import { useCompetitionCommand } from './api';
import { CatalogEditor } from './CatalogEditor';
import { CompetitionData } from './CompetitionData';
import { CupSetup } from './CupSetup';
import { statusText, track } from './labels';
import { RaceEditor } from './RaceEditor';
import { StandingsTables } from './StandingsTables';
import styles from './Competition.module.scss';

function RaceManagement({ view, cup }: { view: CompetitionView; cup: CupView }) {
  const [selectedRound, setSelectedRound] = useState<number>();
  const [selectedRace, setSelectedRace] = useState<string>();
  const round =
    cup.rounds.find((round) => round.number === selectedRound) ??
    cup.rounds.find((round) => !round.completed) ??
    cup.rounds.at(-1);
  const race =
    round?.races.find((race) => race.id === selectedRace) ??
    round?.races.find((race) => !race.results.length) ??
    round?.races.at(-1);

  return (
    <Section title="Resultados">
      <div className={`${styles.panel} ${styles.stack}`}>
        <div className={styles.columns}>
          <label className={styles.field}>
            Ronda
            <select
              value={round?.number ?? ''}
              onChange={(event) => {
                setSelectedRound(Number(event.target.value));
                setSelectedRace(undefined);
              }}
            >
              {cup.rounds.map((entry) => (
                <option value={entry.number} key={entry.number}>
                  {entry.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Carrera
            <select
              value={race?.id ?? ''}
              onChange={(event) => {
                setSelectedRound(round?.number);
                setSelectedRace(event.target.value);
              }}
            >
              {round?.races.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.number} · {track(view, entry.trackId)?.name} ·{' '}
                  {entry.results.length ? 'Registrada' : 'Pendiente'}
                </option>
              ))}
            </select>
          </label>
        </div>
        {race && (
          <RaceEditor
            key={race.id + ':' + race.results.map(({ driverId }) => driverId).join(',')}
            race={race}
            cup={cup}
            view={view}
          />
        )}
      </div>
    </Section>
  );
}

function ManageCup({ cup, view }: { cup: CupView; view: CompetitionView }) {
  const command = useCompetitionCommand();
  const navigate = useNavigate();
  const [showClosure, setShowClosure] = useState(false);
  const [confirmTies, setConfirmTies] = useState(false);
  const tiedPodium = [...cup.standings.drivers, ...cup.standings.teams].some(
    (row) => row.position <= 3 && row.tied,
  );
  const canFinish = cup.rounds.length > 0 && cup.rounds.every((round) => round.completed);
  const canStart = cup.rounds.length > 0 && cup.rounds.every((round) => round.races.length > 0);

  return (
    <SectionPage title={cup.name}>
      <div className={styles.stack}>
        <div className={styles.bar}>
          <span className={styles.badge} data-status={cup.status}>
            {statusText[cup.status]}
          </span>
          <ActionLink to={`/copas/${cup.number}`}>Consultar Copa</ActionLink>
        </div>
        {command.error && (
          <p role="alert" className={styles.notice}>
            {command.error.message}
          </p>
        )}
        {cup.status === 'PENDING' && (
          <>
            <Section title="Inicio de la Copa">
              <div className={styles.panel}>
                <p className={styles.muted}>
                  {canStart
                    ? 'Al iniciar se conservarán la alineación y el calendario guardados.'
                    : 'Guardá al menos una carrera por ronda antes de iniciar.'}
                </p>
                <button
                  className={styles.button}
                  type="button"
                  data-primary="true"
                  disabled={!canStart || command.isPending}
                  onClick={() =>
                    window.confirm(`¿Iniciar ${cup.name} con la configuración guardada?`) &&
                    command.mutate({ path: `/cups/${cup.id}/start`, method: 'POST' })
                  }
                >
                  Iniciar Copa
                </button>
              </div>
            </Section>
            <CupSetup
              key={
                cup.id +
                JSON.stringify([
                  cup.name,
                  cup.entries,
                  cup.rounds.map((round) => round.races.map((race) => race.id)),
                ])
              }
              view={view}
              cup={cup}
            />
          </>
        )}
        {cup.status === 'IN_PROGRESS' && (
          <>
            <RaceManagement view={view} cup={cup} />
            <Section title="Finalización">
              <div className={styles.panel}>
                <p className={styles.muted}>
                  {cup.stats.completedRaces} de {cup.stats.totalRaces} carreras con resultado ·{' '}
                  {cup.rounds.filter((round) => round.completed).length} de {cup.rounds.length}{' '}
                  rondas completas.
                </p>
                {canFinish ? (
                  <button
                    className={styles.button}
                    type="button"
                    onClick={() => setShowClosure(!showClosure)}
                  >
                    {showClosure ? 'Ocultar resumen' : 'Revisar cierre de Copa'}
                  </button>
                ) : (
                  <p className={styles.muted}>Completá todas las carreras para finalizar.</p>
                )}
              </div>
            </Section>
            {canFinish && showClosure && (
              <>
                <StandingsTables standings={cup.standings} view={view} />
                {tiedPodium && (
                  <label className={styles.compact}>
                    <input
                      type="checkbox"
                      checked={confirmTies}
                      onChange={(event) => setConfirmTies(event.target.checked)}
                    />
                    Confirmo que los empates en el podio se conservarán sin adjudicar sus puestos.
                  </label>
                )}
                <div>
                  <button
                    className={styles.button}
                    data-primary="true"
                    type="button"
                    disabled={command.isPending || (tiedPodium && !confirmTies)}
                    onClick={() =>
                      window.confirm(`¿Finalizar ${cup.name} y publicar su clasificación?`) &&
                      command.mutate(
                        {
                          path: `/cups/${cup.id}/finish`,
                          method: 'POST',
                          body: { confirmTies },
                        },
                        { onSuccess: () => navigate(`/copas/${cup.number}`) },
                      )
                    }
                  >
                    Finalizar Copa
                  </button>
                </div>
              </>
            )}
          </>
        )}
        {cup.status === 'FINISHED' && (
          <EmptyState
            title="Copa finalizada"
            description="La clasificación está disponible en el archivo de Copas."
          />
        )}
      </div>
    </SectionPage>
  );
}

export function AdminPage() {
  const { section } = useParams();
  return (
    <CompetitionData>
      {(view) => {
        if (section === 'nueva')
          return (
            <SectionPage title={`Crear Copa ${view.nextCup.number}`}>
              <CupSetup view={view} />
            </SectionPage>
          );
        if (section) {
          const cup = view.cups.find(({ number }) => number === Number(section));
          return cup ? (
            <ManageCup key={cup.id} cup={cup} view={view} />
          ) : (
            <SectionPage title="Administración">
              <EmptyState
                title="No se encontró la Copa"
                action={<ActionLink to="/administracion">Volver</ActionLink>}
              />
            </SectionPage>
          );
        }
        return (
          <SectionPage title="Administración">
            <div className={styles.stack}>
              <div>
                <ActionLink to="/administracion/nueva">Crear Copa {view.nextCup.number}</ActionLink>
              </div>
              {view.cups
                .filter((cup) => cup.status !== 'FINISHED')
                .map((cup) => (
                  <div key={cup.id} className={`${styles.bar} ${styles.panel}`}>
                    <strong>{cup.name}</strong>
                    <span className={styles.badge} data-status={cup.status}>
                      {statusText[cup.status]}
                    </span>
                    <ActionLink to={`/administracion/${cup.number}`}>
                      {cup.status === 'IN_PROGRESS' ? 'Cargar resultados' : 'Configurar Copa'}
                    </ActionLink>
                  </div>
                ))}
              <CatalogEditor view={view} />
            </div>
          </SectionPage>
        );
      }}
    </CompetitionData>
  );
}
