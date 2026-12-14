import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type {
  CircuitSetting,
  CompetitionView,
  EmblematicTrackInput,
  RecoverableWinner,
} from '@ring-racers/shared';
import { request, useCompetitionCommand } from '../competition/api';
import { person, team } from '../competition/labels';
import form from '../competition/Competition.module.scss';
import { TrackImageField } from './TrackImageField';

export function CircuitForm({
  view,
  setting,
  close,
}: {
  view: CompetitionView;
  setting?: CircuitSetting;
  close: () => void;
}) {
  const [trackId, setTrackId] = useState(setting?.id ?? '');
  const [text, setText] = useState('');
  const [displayName, setDisplayName] = useState(setting?.name ?? '');
  const [image, setImage] = useState<EmblematicTrackInput['image']>();
  const [sortOrder, setSortOrder] = useState(
    setting?.sortOrder ??
      Math.min(
        9999,
        Math.max(0, ...(view.emblematicTracks ?? []).map((track) => track.sortOrder)) + 10,
      ),
  );
  const [active, setActive] = useState(setting?.active ?? true);
  const [recover, setRecover] = useState(!setting);
  const command = useCompetitionCommand(close);
  const path = `/tracks/emblematic/${encodeURIComponent(trackId)}`;
  const preview = useQuery({
    queryKey: ['tracks', 'recovery', trackId],
    queryFn: ({ signal }) => request<RecoverableWinner[]>(`${path}/recovery`, { signal }),
    enabled: Boolean(trackId) && active && recover,
  });
  const additions = preview.data?.filter(({ willAdd }) => willAdd).length ?? 0;
  const search = text.trim().toLocaleLowerCase('es');
  const options = view.tracks.flatMap((track) => {
    if (view.emblematicTracks?.some(({ id }) => id === track.id)) return [];
    const cups = view.gameCups
      .filter(({ trackIds }) => trackIds.includes(track.id))
      .map(({ name }) => name);
    const label = [track.name, ...(cups.length ? cups : ['Sin Cup del juego'])].join(' · ');
    return track.id === trackId || label.toLocaleLowerCase('es').includes(search)
      ? [{ ...track, label }]
      : [];
  });

  return (
    <form
      className={`${form.panel} ${form.stack}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (
          setting?.active &&
          !active &&
          !window.confirm(
            '¿Retirar este circuito? Conservará sus galardones y dejará de conceder nuevos automáticamente.',
          )
        )
          return;
        command.mutate({
          path,
          method: setting ? 'PUT' : 'POST',
          body: { displayName, image, sortOrder, active, recover: active && recover },
        });
      }}
    >
      {!setting && (
        <div className={form.columns}>
          <label className={form.field}>
            Buscar circuito o Cup del juego
            <input type="search" value={text} onChange={(event) => setText(event.target.value)} />
          </label>
          <label className={form.field}>
            Circuito
            <select
              required
              value={trackId}
              onChange={(event) => {
                setTrackId(event.target.value);
                setDisplayName(view.tracks.find(({ id }) => id === event.target.value)?.name ?? '');
              }}
            >
              <option value="">Seleccioná un circuito</option>
              {options.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      <div className={form.columns}>
        <label className={form.field}>
          Nombre de presentación
          <input
            required
            maxLength={100}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>
        <label className={form.field}>
          Orden de aparición
          <input
            required
            type="number"
            min={0}
            max={9999}
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.valueAsNumber || 0)}
          />
        </label>
      </div>
      <TrackImageField current={setting?.imagePath ?? null} onChange={setImage} />
      {setting && (
        <label className={form.compact}>
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
          />{' '}
          Circuito activo
        </label>
      )}
      <label className={form.compact}>
        <input
          type="checkbox"
          checked={recover}
          disabled={!active}
          onChange={(event) => setRecover(event.target.checked)}
        />{' '}
        Recuperar automáticamente ganadores de carreras anteriores
      </label>
      {trackId && active && recover && (
        <div className={form.panel} aria-live="polite">
          {preview.isPending && <p>Buscando resultados oficiales…</p>}
          {preview.isError && (
            <p role="alert" className={form.notice}>
              {preview.error.message}
            </p>
          )}
          {preview.data && (
            <>
              <p>{additions === 1 ? '1 galardón' : `${additions} galardones`} por incorporar</p>
              {preview.data.length ? (
                <ul className={form.list}>
                  {preview.data.map((winner) => (
                    <li key={`${winner.raceId}:${winner.driverId}`}>
                      {view.cups.find(({ id }) => id === winner.cupId)?.name} · Ronda{' '}
                      {winner.roundNumber} · Carrera {winner.raceNumber} ·{' '}
                      {person(view, winner.driverId).name} · {team(view, winner.teamId)?.name}
                      {!winner.willAdd && ' · Registrado o revisado'}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={form.muted}>Sin llegadas completas en este circuito.</p>
              )}
            </>
          )}
        </div>
      )}
      {command.error && (
        <p role="alert" className={form.notice}>
          {command.error.message}
        </p>
      )}
      <div className={form.actions}>
        <button
          type="submit"
          className={form.button}
          data-primary="true"
          disabled={
            !trackId ||
            (!setting && !image) ||
            command.isPending ||
            (active && recover && !preview.data)
          }
        >
          Guardar circuito
        </button>
        <button type="button" className={form.button} onClick={close}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
