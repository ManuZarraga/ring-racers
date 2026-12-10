import rules from '../../../docs/reglamento.md?raw';
import { Section } from '../components/Section';
import { SectionPage } from './SectionPage';
import styles from './RulesPage.module.scss';

const [, ...articles] = rules.replace(/\r\n/g, '\n').trim().split(/^## /m);

function RuleBlock({ block }: { block: string }) {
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
