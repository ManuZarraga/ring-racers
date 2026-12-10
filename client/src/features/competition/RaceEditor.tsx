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
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import type { CompetitionView, CupView, RaceView } from '@ring-racers/shared';
import { AssetMark } from '../../components/AssetMark';
import { DriverImage } from '../../components/DriverImage';
import { useCompetitionCommand } from './api';
import { person, team } from './labels';
import styles from './Competition.module.scss';

function ResultRow({
  id,
  position,
  points,
  total,
  cup,
  view,
  move,
}: {
  id: string;
  position: number;
  points: number;
  total: number;
  cup: CupView;
  view: CompetitionView;
  move: (to: number) => void;
}) {
  const sorting = useSortable({ id });
  const driver = person(view, id);
  const constructor = team(view, cup.entries.find((entry) => entry.driverId === id)?.teamId ?? '');
  return (
    <li
      ref={sorting.setNodeRef}
      className={styles.resultRow}
      style={{
        transform: CSS.Transform.toString(sorting.transform),
        transition: sorting.transition,
      }}
    >
      <button
        type="button"
        className={styles.button}
        aria-label={`Arrastrar a ${driver.name}`}
        {...sorting.attributes}
        {...sorting.listeners}
      >
        <GripVertical size={17} />
      </button>
      <span className={styles.position}>{position}</span>
      <AssetMark kind="team" label={constructor?.name ?? 'Escudería'} src={constructor?.logoPath} />
      <DriverImage driver={driver} variant="ranking" alt="" />
      <span>{driver.name}</span>
      <strong>{points} pts</strong>
      <div className={styles.actions}>
        <button
          className={styles.button}
          type="button"
          disabled={position === 1}
          aria-label={`Subir a ${driver.name}`}
          onClick={() => move(position - 2)}
        >
          ↑
        </button>
        <button
          className={styles.button}
          type="button"
          disabled={position === total}
          aria-label={`Bajar a ${driver.name}`}
          onClick={() => move(position)}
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
  const [order, setOrder] = useState(
    race.results.length
      ? race.results.map(({ driverId }) => driverId)
      : cup.entries.map(({ driverId }) => driverId),
  );
  const command = useCompetitionCommand(race.results.length ? undefined : onFirstSave);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= order.length) return;
    setOrder((current) => arrayMove(current, from, to));
  }
  return (
    <div className={styles.stack}>
      <p className={styles.muted}>
        Ordená a todos los pilotos por llegada. Podés arrastrarlos o usar los botones de posición.
      </p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={({ active, over }) => {
          if (over) move(order.indexOf(String(active.id)), order.indexOf(String(over.id)));
        }}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <ol className={styles.people}>
            {order.map((id, index) => (
              <ResultRow
                key={id}
                id={id}
                position={index + 1}
                points={cup.points[index] ?? 0}
                total={order.length}
                cup={cup}
                view={view}
                move={(to) => move(index, to)}
              />
            ))}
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
              body: { driverIds: order },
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
