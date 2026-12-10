import { useState } from 'react';
import type { CatalogInput, CatalogKind, CompetitionView } from '@ring-racers/shared';
import { useCompetitionCommand } from './api';
import styles from './Competition.module.scss';

type CatalogItem = CatalogInput & { id: string };

function CatalogForm({
  kind,
  item,
  done,
}: {
  kind: CatalogKind;
  item?: CatalogItem;
  done: (id: string) => void;
}) {
  const command = useCompetitionCommand();
  const [form, setForm] = useState<CatalogInput>(
    item ?? { name: '', imagePath: null, active: true, isEmblematic: false },
  );
  return (
    <form
      className={styles.stack}
      onSubmit={(event) => {
        event.preventDefault();
        command.mutate(
          { path: `/catalog/${kind}`, method: 'POST', body: form },
          { onSuccess: (result) => done(result.id) },
        );
      }}
    >
      <label className={styles.field}>
        Nombre
        <input
          required
          maxLength={100}
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
        />
      </label>
      <label className={styles.field}>
        Ruta {kind === 'drivers' ? 'del retrato' : kind === 'teams' ? 'del logo' : 'de la imagen'}
        <input
          placeholder="/assets/…"
          value={form.imagePath ?? ''}
          onChange={(event) => setForm({ ...form, imagePath: event.target.value || null })}
        />
      </label>
      {kind === 'drivers' && (
        <>
          <label className={styles.field}>
            Ruta del icono de clasificación
            <input
              placeholder="/assets/…"
              value={form.rankingIconPath ?? ''}
              onChange={(event) =>
                setForm({ ...form, rankingIconPath: event.target.value || null })
              }
            />
          </label>
          <label className={styles.field}>
            Ruta del icono de minimapa
            <input
              placeholder="/assets/…"
              value={form.minimapIconPath ?? ''}
              onChange={(event) =>
                setForm({ ...form, minimapIconPath: event.target.value || null })
              }
            />
          </label>
        </>
      )}
      {(kind === 'drivers' || kind === 'teams') && (
        <label className={styles.compact}>
          <input
            type="checkbox"
            checked={form.active ?? true}
            onChange={(event) => setForm({ ...form, active: event.target.checked })}
          />
          Disponible para nuevas Copas
        </label>
      )}
      {kind === 'tracks' && (
        <label className={styles.compact}>
          <input
            type="checkbox"
            checked={form.isEmblematic ?? false}
            onChange={(event) => setForm({ ...form, isEmblematic: event.target.checked })}
          />
          Circuito emblemático
        </label>
      )}
      {command.error && (
        <p role="alert" className={styles.notice}>
          {command.error.message}
        </p>
      )}
      {command.isSuccess && (
        <p role="status" className={styles.muted}>
          Cambios guardados.
        </p>
      )}
      <div>
        <button
          type="submit"
          className={styles.button}
          data-primary="true"
          disabled={command.isPending}
        >
          Guardar
        </button>
      </div>
    </form>
  );
}

function Editor({
  kind,
  title,
  entries,
}: {
  kind: CatalogKind;
  title: string;
  entries: CatalogItem[];
}) {
  const [id, setId] = useState('');
  return (
    <details className={styles.panel}>
      <summary>{title}</summary>
      <div className={styles.stack}>
        <label className={styles.field}>
          Registro
          <select value={id} onChange={(event) => setId(event.target.value)}>
            <option value="">Crear registro</option>
            {entries.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.name}
              </option>
            ))}
          </select>
        </label>
        <CatalogForm
          key={id}
          kind={kind}
          item={entries.find((entry) => entry.id === id)}
          done={setId}
        />
      </div>
    </details>
  );
}

function Lineups({ view }: { view: CompetitionView }) {
  const command = useCompetitionCommand();
  return (
    <details className={styles.panel}>
      <summary>Alineaciones actuales</summary>
      <p className={styles.muted}>
        Cada cambio se guarda al elegir una escudería. Las participaciones de las Copas guardadas se
        mantienen.
      </p>
      <div className={styles.cards}>
        {view.drivers.map((driver) => (
          <label key={driver.id} className={styles.field}>
            {driver.name}
            <select
              value={driver.teamId ?? ''}
              disabled={command.isPending || !driver.active}
              onChange={(event) =>
                command.mutate({
                  path: `/catalog/lineup/${driver.id}`,
                  method: 'PUT',
                  body: { teamId: event.target.value || null },
                })
              }
            >
              <option value="">Sin escudería</option>
              {view.teams
                .filter((team) => team.active || team.id === driver.teamId)
                .map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
            </select>
          </label>
        ))}
      </div>
      {command.error && (
        <p role="alert" className={styles.notice}>
          {command.error.message}
        </p>
      )}
    </details>
  );
}

export function CatalogEditor({ view }: { view: CompetitionView }) {
  return (
    <div className={styles.stack}>
      <Editor
        kind="drivers"
        title="Pilotos"
        entries={view.drivers.map(
          ({ id, name, active, portraitPath, rankingIconPath, minimapIconPath }) => ({
            id,
            name,
            active,
            imagePath: portraitPath,
            rankingIconPath,
            minimapIconPath,
          }),
        )}
      />
      <Editor
        kind="teams"
        title="Escuderías"
        entries={view.teams.map(({ id, name, active, logoPath }) => ({
          id,
          name,
          active,
          imagePath: logoPath,
        }))}
      />
      <Lineups view={view} />
      <Editor kind="game-cups" title="Cups del videojuego" entries={view.gameCups} />
      <Editor kind="tracks" title="Circuitos" entries={view.tracks} />
    </div>
  );
}
