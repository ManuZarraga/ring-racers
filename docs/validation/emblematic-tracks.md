# Circuitos emblemáticos durante la Copa 10

## Respaldo y estado deportivo

La base oficial se resolvió a `server/prisma/championship.db`. El respaldo consistente `backups/before-emblematic-tracks-2026-12-14T15-24-23-468Z.db` se abrió en modo de lectura y pasó `integrity_check` y `foreign_key_check`. El JSON de igual nombre guarda la huella, los resultados de la reconciliación inicial y los galardones de archivo. La Copa 9 estaba finalizada con 24 carreras y 336 resultados. La Copa 10, en curso, tenía 15 carreras y 210 resultados. Se conservaron las ocho Copas del archivo oficial.

## Activación ensayada

Se aplicó `20261214000000_emblematic_track_administration` mediante Prisma en una copia temporal. La migración conserva las tablas deportivas y registra las configuraciones y victorias de las cuatro pistas originales. Luego se ejecutó dos veces `activate-emblematic-tracks.ts --apply` en la copia.

| Circuito             | Identidad del juego     | Reconocimiento retrospectivo                                        |
| -------------------- | ----------------------- | ------------------------------------------------------------------- |
| Blue Mountain Zone 2 | `RR_BlueMountain2`      | Dr. Robotnik, Xtreme Tech, Copa 9 · Flame Cup · ronda 2 · carrera 4 |
| Azure Axiom          | `RR_AzureAxiom`         | Jet, Babylon, Copa 10 · Chao Cup · ronda 3 · carrera 5              |
| Abyss Garden Zone    | `RR_AbyssGarden`        | Sin llegada completa                                                |
| Crimson Core Zone    | `RR_CrimsonCore`        | Sin llegada completa                                                |
| Operator's Overspace | `RR_OperatorsOverspace` | Pendiente en Wing Cup, ronda 4 · carrera 5 de Copa 10               |
| Thunder Piston Zone  | `RR_ThunderPiston`      | Sin llegada completa                                                |

Ambas llegadas confirmadas tenían 14 resultados y coincidían con el ganador y su escudería histórica. Los registros originales incluyen cinco galardones importados sin Copa identificada y dos victorias con llegada completa, de Vectorman en Speed Highway y Silver en Death Egg. La ampliación aporta dos galardones para un total de nueve en la copia. Los cinco registros importados mantienen su procedencia. El archivo de Copas 1 a 8 carece de victorias con pista identificada para estas diez pistas.

## Activación oficial

El 14 de diciembre de 2026 se aplicó la migración autorizada a `server/prisma/championship.db` después de crear y verificar `backups/before-emblematic-official-2026-12-14T15-47-04-268Z.db`. La simulación del activador confirmó las dos llegadas. La ejecución con `--apply` activó las seis pistas en el catálogo existente y reconoció las victorias de Dr. Robotnik y Jet.

La base oficial pasó `integrity_check` y `foreign_key_check`. Las 21 tablas de datos anteriores coincidieron fila por fila con el respaldo, y las consultas conservaron las Copas, los resultados y las clasificaciones. La Copa 10 siguió en curso con 15 de 25 carreras y 210 resultados individuales. La API devolvió diez circuitos activos, sus diez imágenes y nueve galardones. Los archivos `-activation.json` y `-verification.json` guardan los resultados de ambas operaciones junto al respaldo actualizado.

Para repetir la activación en otra base, verificá `DATABASE_URL` y ejecutá desde `server/` `npm exec -- prisma migrate deploy` y luego `npm exec -- tsx prisma/activate-emblematic-tracks.ts --apply`. Omitir `--apply` genera un reporte de simulación. El activador identifica las pistas por `mapId` y conserva la configuración ya registrada.

## Verificación de la copia

La copia migrada pasó las comprobaciones de SQLite. Se compararon las 21 tablas originales fila por fila y la API devolvió las mismas Copas, resultados, clasificaciones y estadísticas que el respaldo sin migrar. La Copa 10 conserva 15 carreras completadas de 25 y 210 filas de resultados. La base oficial mantuvo la huella SHA-256 `f12e80706191a24d12bafb3d99c87b55e9167f27f22bfff4e9fe9feb5b4d8cc5`.

Pasaron `npm run build`, `npm test` con 58 pruebas, `npm run lint` y `npm run format:check`. Las pruebas de API crearon bases temporales. Cubrieron cargas inválidas, reemplazo de imágenes, duplicados, recuperación de P1 compartidos, correcciones manuales, anulación, restauración, retiro y reactivación. Prettier excluye las carpetas locales de asistentes de `server/`.

En Edge se verificaron la cuadrícula a 1600 y 390 píxeles, el carrusel desplazable, el artículo 7 dinámico, la carrera y las estadísticas de Copa 10, Historia, Palmarés y los perfiles de Jet y Babylon. Se compararon los bytes de los diez PNG en desarrollo y en el cliente compilado con sus originales. Desde Administración se agregó un circuito de prueba en otra copia, se previsualizó y guardó una imagen y se recuperó su victoria registrada. La imagen siguió disponible después de recompilar Vite y reiniciar Express.

Los cambios se concentran en el esquema y la migración de Prisma, el activador `server/prisma/activate-emblematic-tracks.ts`, el servicio `server/src/services/emblematic/`, la ruta `server/src/routes/emblematic.ts`, la vista y formularios `client/src/features/tracks/`, y sus integraciones en Inicio, Administración, Rondas, perfiles y Reglamento.

## Imágenes y respaldos

Las diez imágenes base son PNG originales de `assets/tracks/`. Los archivos agregados desde Administración se validan por extensión y contenido, se decodifican con un límite de 24 millones de píxeles y se almacenan como imágenes estáticas de hasta 1920 píxeles por lado. Las cargas aceptan hasta 10 MB y generan una ruta estable por huella. La transacción guarda la imagen y su referencia juntas. Las imágenes anteriores se conservan junto al respaldo de la base, incluidas las que compartan otras pistas. [Validación y decodificación en Sharp](https://sharp.pixelplumbing.com/api-constructor/).
