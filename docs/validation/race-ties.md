# Verificación de posiciones compartidas

## Base oficial y respaldo

`DATABASE_URL` resolvió a `server/prisma/championship.db`. Antes de implementar el cambio, se abrió en modo de sólo lectura para generar el respaldo consistente `backups/before-race-ties-2026-12-10T20-34-31-378Z.db`. El respaldo se abrió y pasó `integrity_check` y `foreign_key_check`. El archivo JSON del mismo nombre guarda el estado previo devuelto por la API, incluidos el calendario, las inscripciones, las clasificaciones y los reconocimientos.

La Copa 9 `cmxht9anw0000dgvsm0qnd1xm` estaba en curso, con 14 pilotos, 24 carreras programadas, 19 completadas y 266 resultados individuales. Goggles Cup tenía cinco carreras pendientes.

## Ensayo de migración

Prisma aplicó `20261210030000_shared_race_positions` en una copia temporal del respaldo. La comparación confirmó las mismas nueve Copas, 45 rondas, 24 carreras, 266 filas de resultados, 126 inscripciones de pilotos, 63 inscripciones de escudería y cinco galardones históricos. Se preservaron los IDs, el calendario, las relaciones, las posiciones, los puntos y los reconocimientos. Los resultados anteriores conservaron su posición como `finishOrder`.

La API devolvió el mismo estado deportivo antes y después de migrar. La comprobación omitió únicamente los nuevos campos `finishOrder` y `raceTiesEnabled`. Otra copia con el esquema anterior permitió consultar y guardar posiciones únicas, y rechazó un empate con el error `RACE_TIES_MIGRATION_REQUIRED`.

## Reconciliación de 765 Stadium Zone

En SQLite temporal, Pulseman y Vectorman compartieron el P1 con **21 puntos** cada uno. Metal Sonic conservó el P3 y sumó **15 puntos**. Hubo **101 puntos disponibles, 100 repartidos y uno descartado**. Los dos ganadores y Metal Sonic sumaron un podio cada uno. Bitstream sumó 42 puntos, una victoria y un doblete. La carrera se contabilizó una vez.

| Pos. después | Piloto    | Antes | Después | Escudería    | Antes | Después |
| -----------: | --------- | ----: | ------: | ------------ | ----: | ------: |
|            1 | Tikal     |   248 |     260 | Bitstream    |   465 |     507 |
|            2 | Vectorman |   235 |     256 | Futtur       |   347 |     351 |
|            3 | Pulseman  |   230 |     251 | Ancient Tide |   320 |     333 |
|            4 | Silver    |   187 |     187 | Huntersnatch |   256 |     270 |
|            5 | Knuckles  |   171 |     179 | Xtreme Tech  |   259 |     259 |
|            6 | Blaze     |   160 |     164 | Silent Surge |   165 |     177 |
|            7 |           |       |         | Hi-Spec Robo |   107 |     122 |

El ensayo eliminó después la llegada simulada y recuperó el estado inicial de la copia migrada. La huella SHA-256 del archivo oficial se mantuvo en `b0923da86080b0217f46ebbee26741653a5557d0dcac8dd586fa95ebc4e3e8aa`.

## Pruebas

Pasaron `npm run build`, `npm test` (33 pruebas de backend y 23 de frontend), `npm run lint` y `npm run format:check`. Las pruebas de API crean su propia base SQLite temporal.

En Edge con una copia migrada temporal se verificaron el editor sin empates, el arrastre, los empates en P1, P3 y P10, los grupos simultáneos, el resumen de puntos, la reapertura de una llegada guardada y la actualización de los standings. El panel Ganadores P1 mostró ambos minimaps en una tarjeta en escritorio y a 390 píxeles. Inicio mostró los dos retratos y el reglamento presentó la tabla del artículo 9. La misma prueba consultó Rondas, Resultados, Estadísticas, Historia, Palmarés y ambos perfiles después de guardar la victoria compartida en la copia.

## Activación en la base oficial

El 10 de diciembre de 2026, con autorización expresa, se generó un nuevo respaldo en `backups/before-race-ties-official-2026-12-10T20-56-50-905Z.db`. La copia abrió correctamente y pasó `integrity_check` y `foreign_key_check`. Prisma aplicó únicamente `20261210030000_shared_race_positions` mediante `migrate deploy`.

La base migrada volvió a pasar ambas comprobaciones. Todas las filas de competición coincidieron con las del respaldo al comparar las columnas originales. Los 266 resultados existentes conservaron su posición como `finishOrder`. La API devolvió el mismo estado deportivo, con `raceTiesEnabled` en `true`. La Copa 9 conservó 19 carreras completadas y las cinco de Goggles Cup pendientes. El respaldo incluye la captura previa `.json` y un archivo `-verification.json` con las comprobaciones posteriores.

Para registrar el empate, abrí **Administración → Copa 9 → Goggles Cup → 765 Stadium Zone**, ordená a los 14 pilotos y usá **=** entre Pulseman y Vectorman. Antes de guardar, la vista previa muestra 21 puntos para cada uno y un punto descartado.
