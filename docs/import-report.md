# Reporte de importación

## 5.1 Recursos gráficos de pilotos

El manifiesto `assets/characters.json` aporta el nombre canónico, el nombre interno y las rutas. Se contrastó cada identificador con los archivos PNG encontrados en `assets/characters/`. Dr. Eggman corresponde a Dr. Robotnik y Trouble Bruin a Maruyama en el manifiesto.

| Variante      | Directorio                     | Dimensiones originales |
| ------------- | ------------------------------ | ---------------------- |
| Retrato       | `assets/characters/portraits/` | 32 × 32                |
| Clasificación | `assets/characters/ranking/`   | 16 × 16                |
| Minimapa      | `assets/characters/minimap/`   | 12 × 12                |

Los recursos conservan sus píxeles y transparencia original. Los 26 minimapas y un retrato tienen píxeles transparentes. Los otros 25 retratos y los 26 iconos de clasificación son opacos en origen.

**78 de 78 asociaciones verificadas**. El inventario contiene 26 retratos, 26 iconos de clasificación y 26 de minimapa.

| Piloto       | Nombre de archivo | Retrato    | Clasificación | Minimapa   |
| ------------ | ----------------- | ---------- | ------------- | ---------- |
| Bark         | `bark.png`        | Disponible | Disponible    | Disponible |
| Bean         | `bean.png`        | Disponible | Disponible    | Disponible |
| Blaze        | `blaze.png`       | Disponible | Disponible    | Disponible |
| Chaos Zero   | `chaos-zero.png`  | Disponible | Disponible    | Disponible |
| Dr. Robotnik | `dr-robotnik.png` | Disponible | Disponible    | Disponible |
| Emerl        | `emerl.png`       | Disponible | Disponible    | Disponible |
| Espio        | `espio.png`       | Disponible | Disponible    | Disponible |
| Fang         | `fang.png`        | Disponible | Disponible    | Disponible |
| Headdy       | `headdy.png`      | Disponible | Disponible    | Disponible |
| Jet          | `jet.png`         | Disponible | Disponible    | Disponible |
| Knuckles     | `knuckles.png`    | Disponible | Disponible    | Disponible |
| Maruyama     | `maruyama.png`    | Disponible | Disponible    | Disponible |
| Mecha Sonic  | `mecha-sonic.png` | Disponible | Disponible    | Disponible |
| Metal Sonic  | `metal-sonic.png` | Disponible | Disponible    | Disponible |
| Mighty       | `mighty.png`      | Disponible | Disponible    | Disponible |
| Pulseman     | `pulseman.png`    | Disponible | Disponible    | Disponible |
| Rouge        | `rouge.png`       | Disponible | Disponible    | Disponible |
| Shadow       | `shadow.png`      | Disponible | Disponible    | Disponible |
| Silver       | `silver.png`      | Disponible | Disponible    | Disponible |
| Sonic        | `sonic.png`       | Disponible | Disponible    | Disponible |
| Surge        | `surge.png`       | Disponible | Disponible    | Disponible |
| Tails        | `tails.png`       | Disponible | Disponible    | Disponible |
| Tikal        | `tikal.png`       | Disponible | Disponible    | Disponible |
| Vector       | `vector.png`      | Disponible | Disponible    | Disponible |
| Vectorman    | `vectorman.png`   | Disponible | Disponible    | Disponible |
| Whisper      | `whisper.png`     | Disponible | Disponible    | Disponible |

El catálogo gráfico se carga con `npm run db:setup`. La migración agrega tres columnas opcionales a `Driver` y preserva `iconPath`. El seed sólo completa rutas vacías y mantiene las asignaciones existentes.

Para repetir la comprobación y obtener la matriz actual, ejecutá `npm run --silent audit:driver-assets` desde la raíz.

## Carga de las ocho Copas

La migración `20261210010000_competition` incorporó alineaciones vigentes, catálogo de Cups, procedencia de Copas, ganadores parciales y dobletes agregados. Se verificó un respaldo SQLite antes de la migración y el comando guardó otro en `backups/` antes de aplicar la importación.

| Entidad                                   | Registros |
| ----------------------------------------- | --------: |
| Escudería                                 |        13 |
| Piloto                                    |        26 |
| Alineación actual                         |        26 |
| Copa finalizada de archivo                |         8 |
| Ronda                                     |        40 |
| Inscripción de piloto                     |       112 |
| Inscripción de escudería                  |        56 |
| Puntuación individual de ronda            |       560 |
| Standings finales de piloto               |       112 |
| Standings finales de constructor          |        56 |
| Ganador parcial de carrera                |       197 |
| Agregado histórico de dobletes            |        16 |
| Galardón emblemático                      |         5 |
| Carrera con resultado completo recuperado |         0 |

Cada edición tiene siete escuderías, catorce pilotos y 70 puntuaciones de ronda. Los subtotales por piloto concilian con el total de su escudería y con las dos clasificaciones finales.

| Copa | Ganadores R1–R5 | Dobletes por escudería                             | Puntos finales de cada campeonato |
| ---: | --------------- | -------------------------------------------------- | --------------------------------: |
|    1 | 5, 5, 5, 5, 5   | Chaotix ×1                                         |                              4026 |
|    2 | 4, 5, 5, 5, 4   | Chaotix ×1                                         |                              4041 |
|    3 | 5, 5, 5, 4, 5   | Treasure ×2, Xtreme Tech ×1                        |                              3864 |
|    4 | 5, 5, 5, 5, 5   | Hooligans ×1                                       |                              4017 |
|    5 | 5, 5, 5, 5, 5   | Hooligans ×3, Xtreme Tech ×1, Akcell ×1, Gyzoid ×1 |                              4041 |
|    6 | 5, 5, 5, 5, 5   | Hooligans ×3, Hi-Spec Robo ×1, Treasure ×1         |                              4025 |
|    7 | 5, 5, 5, 5, 5   | Hooligans ×2                                       |                              2531 |
|    8 | 5, 5, 5, 5, 5   | Treasure ×1, Xtreme Tech ×2, Gyzoid ×1             |                              2513 |

| Circuito      | Pilotos con galardón histórico |
| ------------- | ------------------------------ |
| City Scape    | Fang y Maruyama                |
| Speed Highway | Knuckles                       |
| Death Egg     | Silver                         |
| Las Vegas     | Bean                           |

### Correcciones y cobertura

- Bark obtuvo 458 puntos en Copa 6. Se usaron los totales de `COPA 6!J20` y `Standings COPA6!D3`, y se cotejó el podio confirmado.
- Las participaciones de Dr. Eggman se vincularon a Dr. Robotnik con su rótulo original conservado. Las variantes «Emeral Cup» y «S.P.B Cup» se normalizaron según la rotación confirmada.
- Falta el ganador de la carrera 1 en las rondas 1 y 5 de Copa 2. Las demás posiciones retienen su número de carrera.
- Los bloques P1, dobletes y galardones carecen del orden completo de llegada. Los galardones emblemáticos carecen de Copa o carrera identificada. Tampoco se cargaron fechas históricas ni circuitos inferidos.
- Se contrastaron las 30 capturas intermedias disponibles con los acumulados calculados. Las 630 cifras concilian. Los empates visibles en las capturas comparten posición en la aplicación.

### Reproducción y controles

El manifiesto `server/prisma/history-manifest.json` guarda la huella del Excel, los valores y las referencias a celdas o dibujos. Para regenerarlo en Windows:

```powershell
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$book = 'reference/Campeonato Ring Racers (2).xlsx'
$evidence = Join-Path $env:TEMP 'ring-racers-workbook-evidence.json'
$json = powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/history/read-workbook.ps1 -Workbook $book
[IO.File]::WriteAllText($evidence, $json, [Text.UTF8Encoding]::new($false))
node scripts/history/extract.mjs $evidence server/prisma/history-manifest.json
```

La simulación `npm run import:history:dry-run` verifica el manifiesto contra la huella del Excel. `npm run import:history` aplica la carga de forma transaccional. Las pruebas automatizadas verifican la repetición idempotente, cantidades, puntos, campeones, empates, Copa 9 y recálculo al corregir los resultados. La Copa 9 de prueba se registra en SQLite temporal.

Pasaron 20 pruebas automatizadas, compilación, ESLint y Prettier. El build de producción se verificó en Edge con los cortes de Copa 8, Historia, Palmarés, escuderías, gráficos y creación, inicio y carga de resultados de Copa 9 en una copia temporal. La base principal conserva las ocho Copas importadas y SQLite informó integridad correcta y cero violaciones de claves foráneas.
