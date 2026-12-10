import { readDriverAssetCatalog } from '../src/services/driver-asset-catalog.js';

const drivers = await readDriverAssetCatalog();
drivers.sort((first, second) => first.name.localeCompare(second.name, 'es'));
const totals = (['portrait', 'ranking', 'minimap'] as const).map(
  (variant) => drivers.filter((driver) => driver[variant].url).length,
);
const total = totals.reduce((count, variantCount) => count + variantCount, 0);

function availability(asset: { path: string; url: string | null }) {
  return asset.url ? 'Disponible' : `Falta \`${asset.path}\``;
}

console.log(
  `**${total}/${drivers.length * 3} asociaciones**. Retratos: ${totals[0]}. Clasificación: ${totals[1]}. Minimapa: ${totals[2]}.\n`,
);
console.log('| Piloto | Nombre de archivo | Retrato | Clasificación | Minimapa |');
console.log('| --- | --- | --- | --- | --- |');
for (const { name, slug, portrait, ranking, minimap } of drivers) {
  console.log(
    `| ${name} | \`${slug}.png\` | ${availability(portrait)} | ${availability(ranking)} | ${availability(minimap)} |`,
  );
}
