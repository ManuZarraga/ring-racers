import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Equal, GripVertical } from 'lucide-react';
import type { CompetitionView, CupView, RaceView } from '@ring-racers/shared';
import { groupFinishOrder, scoreRace } from '@ring-racers/shared';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { useCompetitionCommand } from './api';
import { person, team } from './labels';
import { moveFinishDriver, toggleFinishTie } from './race-finish-order';
import styles from './Competition.module.scss';
import editor from './RaceEditor.module.scss';

function ResultRow({
  id,
  position,
  points,
  total,
  finishOrder,
  tied,
  tiesPrevious,
  previousName,
  toggleTie,
  cup,
  view,
  move,
}: {
  id: string;
  position: number;
  points: number;
  total: number;
  finishOrder: number;
  tied: boolean;
  tiesPrevious: boolean;
  previousName?: string;
  toggleTie?: () => void;
  cup: CupView;
  view: CompetitionView;
  move: (to: number) => void;
}) {
  const sorting = useSortable({ id, disabled: { draggable: tied, droppable: false } });
  const driver = person(view, id);
  const constructor = team(view, cup.entries.find((entry) => entry.driverId === id)?.teamId ?? '');
  return (
    <li
      ref={sorting.setNodeRef}
      className={`${styles.resultRow} ${editor.row}`}
      data-tied={tied}
      style={{
        transform: CSS.Transform.toString(sorting.transform),
        transition: sorting.transition,
      }}
    >
      <button
        type="button"
        className={styles.button}
        aria-label={`Arrastrar a ${driver.name}`}
        title={tied ? 'Deshacé el empate antes de mover a este piloto.' : undefined}
        {...sorting.attributes}
        {...sorting.listeners}
        disabled={tied}
      >
        <GripVertical size={17} />
      </button>
      {toggleTie && (
        <span className={editor.ties}>
          {previousName && (
            <button
              type="button"
              className={styles.button}
              aria-pressed={tiesPrevious}
              aria-label={`Empate entre ${previousName} y ${driver.name}`}
              title={tiesPrevious ? 'Separar a estos pilotos' : 'Empatar con el piloto anterior'}
              onClick={toggleTie}
            >
              <Equal size={16} aria-hidden="true" />
            </button>
          )}
        </span>
      )}
      <span
        className={`${styles.position} ${editor.position}`}
        title={tied ? 'Posición compartida' : undefined}
      >
        {position}
        {tied && ' ='}
      </span>
      <AssetMark kind="team" label={constructor?.name ?? 'Escudería'} src={constructor?.logoPath} />
      <DriverImage driver={driver} variant="ranking" alt="" />
      <span>{driver.name}</span>
      <strong>{points} pts</strong>
      <div className={styles.actions}>
        <button
          className={styles.button}
          type="button"
          disabled={finishOrder === 1 || tied}
          aria-label={`Subir a ${driver.name}`}
          onClick={() => move(finishOrder - 2)}
        >
          ↑
        </button>
        <button
          className={styles.button}
          type="button"
          disabled={finishOrder === total || tied}
          aria-label={`Bajar a ${driver.name}`}
          onClick={() => move(finishOrder)}
        >
          ↓
        </button>
      </div>
    </li>
  );
}

export function RaceEditor({
  race,
  cup,
  view,
  onFirstSave,
}: {
  race: RaceView;
  cup: CupView;
  view: CompetitionView;
  onFirstSave: () => void;
}) {
  const [finishGroups, setFinishGroups] = useState(
    race.results.length
      ? groupFinishOrder(race.results)
      : cup.entries.map(({ driverId }) => [driverId]),
  );
  const { results, groups, availablePoints, distributedPoints, discardedPoints } = scoreRace(
    finishGroups,
    cup.points,
  );
  const order = results.map(({ driverId }) => driverId);
  const tiesEnabled = view.raceTiesEnabled === true;
  const ties = groups.filter(({ driverIds }) => driverIds.length > 1);
  const command = useCompetitionCommand(race.results.length ? undefined : onFirstSave);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function move(driverId: string, targetId?: string) {
    if (targetId) setFinishGroups((current) => moveFinishDriver(current, driverId, targetId));
  }
  return (
    <div className={styles.stack}>
      <p className={styles.muted}>
        Ordená a todos los pilotos por llegada. Podés arrastrarlos o usar los botones de posición.
        {tiesEnabled &&
          ' El botón «=» une o separa pilotos consecutivos. Deshacé el empate para mover a uno de sus integrantes.'}
      </p>
      {!tiesEnabled && (
        <p className={styles.muted}>
          Los empates estarán disponibles al aplicar la migración de resultados.
        </p>
      )}
      <div className={editor.summary} aria-live="polite">
        <p>
          {ties.length > 0 && <>Puntos disponibles: {availablePoints} · </>}
          <strong>Puntos repartidos: {distributedPoints}</strong>
          {ties.length > 0 && <> · Puntos descartados por empate: {discardedPoints}</>}
        </p>
        {ties.length > 0 && (
          <ul className={styles.list}>
            {ties.map((group) => (
              <li key={group.position}>
                P{group.position} compartido · En juego: {group.availablePoints} · {group.points}{' '}
                por piloto · Descartados: {group.discardedPoints}
              </li>
            ))}
          </ul>
        )}
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over) move(String(active.id), String(over.id));
        }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol className={styles.people}>
            {results.map(({ driverId, position, points, finishOrder }, index) => {
              const previous = results[index - 1];
              const tiesPrevious = previous?.position === position;
              const tied = tiesPrevious || results[index + 1]?.position === position;
              return (
                <ResultRow
                  key={driverId}
                  id={driverId}
                  position={position}
                  points={points}
                  finishOrder={finishOrder}
                  total={order.length}
                  tied={tied}
                  tiesPrevious={tiesPrevious}
                  previousName={previous && person(view, previous.driverId).name}
                  toggleTie={
                    tiesEnabled
                      ? () => setFinishGroups((current) => toggleFinishTie(current, driverId))
                      : undefined
                  }
                  cup={cup}
                  view={view}
                  move={(to) => move(driverId, order[to])}
                />
              );
            })}
          </ol>
        </SortableContext>
      </DndContext>
      <div className={styles.actions}>
        <button
          className={styles.button}
          data-primary="true"
          type="button"
          disabled={command.isPending || !order.length}
          onClick={() =>
            command.mutate({
              path: `/races/${race.id}/results`,
              method: 'PUT',
              body: ties.length ? { finishGroups } : { driverIds: order },
            })
          }
        >
          Guardar resultado
        </button>
        {race.results.length > 0 && (
          <button
            className={styles.button}
            type="button"
            disabled={command.isPending}
            onClick={() =>
              window.confirm('¿Eliminar el resultado de esta carrera?') &&
              command.mutate({ path: `/races/${race.id}/results`, method: 'DELETE' })
            }
          >
            Eliminar resultado
          </button>
        )}
      </div>
      {command.error && (
        <p role="alert" className={styles.notice}>
          {command.error.message}
        </p>
      )}
      {command.isSuccess && (
        <p role="status" className={styles.muted}>
          Resultado actualizado.
        </p>
      )}
    </div>
  );
}
