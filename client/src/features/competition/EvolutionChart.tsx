import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import styles from './Competition.module.scss';

export type EvolutionPoint = { label: string; points: number; position: number };

export default function EvolutionChart({ data }: { data: EvolutionPoint[] }) {
  const [metric, setMetric] = useState<'points' | 'position'>('points');
  return (
    <div className={styles.panel}>
      <div className={styles.actions}>
        <button
          className={styles.button}
          type="button"
          aria-pressed={metric === 'points'}
          onClick={() => setMetric('points')}
        >
          Puntos
        </button>
        <button
          className={styles.button}
          type="button"
          aria-pressed={metric === 'position'}
          onClick={() => setMetric('position')}
        >
          Posición
        </button>
      </div>
      <div className={styles.chart}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={data} margin={{ top: 14, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#30343a" />
            <XAxis dataKey="label" stroke="#a4a9b2" tick={{ fontSize: 12 }} />
            <YAxis
              allowDecimals={false}
              reversed={metric === 'position'}
              stroke="#a4a9b2"
              tick={{ fontSize: 12 }}
            />
            <Tooltip contentStyle={{ background: '#191c20', border: '1px solid #30343a' }} />
            <Line
              dataKey={metric}
              name={metric === 'position' ? 'Posición' : 'Puntos'}
              stroke="#f8d84d"
              strokeWidth={2}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
