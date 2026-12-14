import rules from '../../../docs/reglamento.md?raw';
import { useQuery } from '@tanstack/react-query';
import { emblematicTracksQuery } from '../services/championship';
import { Section } from '../components/Section';
import { SectionPage } from './SectionPage';
import styles from './RulesPage.module.scss';

const catalogMarker = '<!-- emblematic-catalog -->';
const [, ...articles] = rules
  .replace(/\r\n/g, '\n')
  .replace(/<!-- emblematic-catalog -->[\s\S]*?<!-- end-emblematic-catalog -->/, catalogMarker)
  .trim()
  .split(/^## /m);

function CurrentCircuits() {
  const tracks = useQuery(emblematicTracksQuery);
  if (tracks.isPending) return <p>Cargando circuitos…</p>;
  if (tracks.isError) return <p>No se pudo consultar el catálogo de circuitos.</p>;
  if (!tracks.data.length) return <p>Sin circuitos emblemáticos activos.</p>;
  return (
    <ul>
      {tracks.data.map(({ id, name }) => (
        <li key={id}>{name}</li>
      ))}
    </ul>
  );
}

function RuleBlock({ block }: { block: string }) {
  if (block === catalogMarker) return <CurrentCircuits />;
  if (block.startsWith('### ')) return <h3>{block.slice(4)}</h3>;
  if (block.startsWith('|')) {
    const [header = [], , ...rows] = block.split('\n').map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
    return (
      <table className={styles.points}>
        <thead>
          <tr>
            {header.map((cell) => (
              <th key={cell} scope="col">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, ...values]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {values.map((value, index) => (
                <td key={header[index + 1]}>{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  }
  if (block.startsWith('- ')) {
    return (
      <ul>
        {block.split('\n').map((line) => (
          <li key={line}>{line.slice(2)}</li>
        ))}
      </ul>
    );
  }
  return <p>{block}</p>;
}

export default function RulesPage() {
  return (
    <SectionPage title="Reglamento">
      <div className={styles.articles}>
        {articles.map((article) => {
          const [heading = '', ...blocks] = article.trim().split('\n\n');
          return (
            <Section key={heading} title={heading}>
              <div className={styles.copy}>
                {blocks.map((block) => (
                  <RuleBlock key={block} block={block} />
                ))}
              </div>
            </Section>
          );
        })}
      </div>
    </SectionPage>
  );
}
