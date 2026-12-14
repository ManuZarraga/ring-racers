# Arquitectura

| Workspace | Responsabilidad                                                                                                                                                      |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `client`  | React, React Router, TanStack Query, Lucide y SCSS Modules. Las páginas componen el layout y las funciones por dominio.                                              |
| `server`  | Express y Prisma 7 con el adaptador local de SQLite. Las rutas exponen DTO, el acceso a datos vive en repositorios y la inicialización transaccional en un servicio. |
| `shared`  | Esquemas Zod que validan los contratos HTTP y tipos inferidos para los dos consumidores.                                                                             |

El cliente usa una ruta relativa `/api`. Vite redirige `/api` y `/assets` a Express en loopback. El servidor publica el directorio `assets/` existente y Vite reserva `/bundles` para su compilación. Las mutaciones validan entradas con Zod y usan transacciones de Prisma.

| Lectura                      | Respuesta inicial                                                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/health`            | Estado de la API tras comprobar que SQLite tiene el esquema de copas.                                                         |
| `GET /api/dashboard`         | Número y nombre de la copa en curso, o `activeCup: null`.                                                                     |
| `GET /api/tracks/emblematic` | Identificadores, nombres e imágenes de los circuitos emblemáticos.                                                            |
| `GET /api/drivers`           | Identificadores, nombres y rutas de las tres variantes gráficas de cada piloto. Incluye `iconPath` para registros anteriores. |
| `GET /api/competition`       | Catálogo, alineaciones, copas, cortes de clasificación, estadísticas y galardones.                                            |

El router de competición expone `POST /api/cups` y `PUT /api/cups/:id` para configurar Copas pendientes, `POST /api/cups/:id/start` y `POST /api/cups/:id/finish` para cambiar de estado, y `PUT` y `DELETE /api/races/:id/results` para guardar o retirar el orden de llegada. Administración usa `POST /api/catalog/:kind` y `PUT /api/catalog/lineup/:id`.

`DELETE /api/cups/:id` recibe el nombre exacto en `name` y exige `confirmFinished: true` para una Copa finalizada. Devuelve el ID eliminado. El servidor rechaza las Copas de `OFFICIAL_ARCHIVE` con HTTP 403, crea un respaldo SQLite con `VACUUM INTO` y elimina la edición con sus dependencias en una transacción. Si el respaldo falla, la base conserva la Copa. Las mutaciones invalidan las consultas de competición, dashboard, pilotos y circuitos.

## Entidades e integridad

| Entidades                                                                    | Relaciones                                                                                                                                                                                   |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Driver`, `Team`                                                             | Identidad, estado activo y recursos visuales.                                                                                                                                                |
| `Cup`, `CupTeam`, `CupEntry`                                                 | Una copa inscribe escuderías y vincula cada piloto a una escudería. La misma identidad de piloto puede participar en nuevas copas con equipos distintos.                                     |
| `ScoringSystem`, `ScoringPosition`                                           | La copa referencia una escala de posiciones configurable por datos. La escala de inicio guarda las diez posiciones con puntos. La ausencia de posición representa cero para el motor futuro. |
| `Round`, `Race`, `Track`                                                     | Una ronda pertenece a una copa. Cada carrera pertenece a una ronda y tiene circuito. La numeración se acota a su padre.                                                                      |
| `Result`                                                                     | La clave compuesta vincula carrera y participación de la misma copa. Cada piloto y cada orden visual `finishOrder` son únicos por carrera. La posición deportiva admite empates.             |
| `HistoricalDriverStanding`, `HistoricalTeamStanding`, `HistoricalRoundScore` | Clasificaciones oficiales y subtotales de archivo con procedencia. Admiten empates y pueden existir con cobertura parcial o ausente de carreras.                                             |
| `AwardType`, `HistoricalAward`                                               | Un circuito puede tener un tipo de galardón. El archivo permite atribuir un galardón a un piloto o equipo, con copa opcional y clave de origen única.                                        |

Los campos `recordedName` admiten la denominación histórica del participante en la copa. Las claves foráneas restringen borrados y actualizaciones referenciados. Los `CHECK` de la migración hacen cumplir estados de copa, posiciones positivas y un destinatario por galardón.

En `RESULTS`, el backend calcula las clasificaciones al leer resultados y deriva las victorias emblemáticas y los dobletes. En `OFFICIAL_ARCHIVE`, los puntos por ronda permiten reconstruir los cortes. Los resultados finales usan los standings oficiales. `HistoricalRaceWinner` conserva ganadores parciales con procedencia y circuito opcional. `HistoricalTeamDoubleFinish` conserva recuentos por Copa.

`TeamLineup` vincula el catálogo actual y `CupEntry` conserva la participación histórica. `GameCup` guarda el orden de la rotación y `Round` conserva el nombre que tenía cada Cup al programarla. El índice parcial de SQLite admite una Copa en curso. Las posiciones empatadas comparten rango.

La validación de Copas nuevas exige siete escuderías activas y catorce pilotos activos de sus alineaciones actuales. El servidor verifica estas condiciones al guardar y al iniciar. El número deportivo se obtiene con `MAX(number) + 1` y determina el bloque de Cups sugerido. El ID interno es independiente.

## Catálogo y calendario

`GameCupTrack` relaciona las Cups del juego y sus circuitos con posición única dentro de cada Cup. `Track.mapId` conserva la identidad del juego. `GameCup.catalogKey` identifica la entrada del manifiesto y `headerPath` conserva el PNG original como recurso separado de `imagePath`.

### Circuitos emblemáticos

`EmblematicTrack` extiende la pista por su ID y conserva el nombre de presentación, el orden, la imagen y el estado. `Track` mantiene su nombre canónico y sus relaciones de calendario. `GET /api/tracks/emblematic` devuelve los activos para Inicio y Reglamento. `GET /api/competition` incluye el catálogo completo, las estrellas de calendario y los galardones visibles.

`CircuitVictory` une cada P1 oficial y su escudería con la carrera. El guardado y el borrado de resultados reconcilian esos registros automáticos dentro de la transacción deportiva. Al retirar una pista se conservan los galardones ya obtenidos. Las correcciones aplicadas después siguen los puestos oficiales existentes y quedan documentadas en `CircuitAwardOverride` y `CircuitAwardEvent`. Se conserva `HistoricalAward` como fuente de la importación. La API combina las tres fuentes por carrera y piloto e incluye los registros históricos sin Copa identificada.

`POST` y `PUT /api/tracks/emblematic/:trackId` gestionan la configuración. La ruta `GET .../:trackId/recovery` anticipa los ganadores recuperables. Bajo `.../:trackId/awards`, las operaciones guardan, anulan y restauran galardones con motivos auditables. Las imágenes cargadas se validan, decodifican y guardan por huella en `TrackImage` en la misma transacción que su referencia. Express las sirve por `/api/track-images/:id`. `VACUUM INTO` respalda los datos y estas imágenes juntos. [Verificación](validation/emblematic-tracks.md).

`POST /api/cups` y `PUT /api/cups/:id` reciben cinco objetos `{ gameCupId }`. El servidor valida el catálogo y materializa los `Round` y `Race` efectivos en la misma transacción que guarda la Copa. Las rondas cuyo calendario sigue igual conservan sus carreras. La fecha de inicio y los resultados quedan asociados al calendario materializado.

`GET /api/competition` devuelve la lista ordenada de `trackIds` por Cup y el estado de calendario de cada Copa pendiente. El seed completa únicamente las pendientes con cinco Cups válidas y sin carreras. `POST /api/cups/:id/regenerate-calendar` recibe cinco Cups y reemplaza el calendario de una pendiente previa confirmación, con respaldo SQLite y sin reescribir sus inscripciones.

`CupCalendar` muestra la configuración en cinco tarjetas, con un selector visual y un listado informativo. `GameCupHeader` se comparte con el selector, el progreso, la pestaña Rondas y el anexo histórico. [Catálogo de Cups y circuitos](game-cup-catalog.md).

## Seguimiento de la competición

`PUT /api/races/:id/results` acepta `finishGroups`, un arreglo ordenado de grupos de pilotos consecutivos. Los grupos de un piloto representan puestos individuales. Se conserva la entrada `driverIds` para resultados sin empates. Zod y el servicio validan los catorce pilotos diferentes de la Copa. Sólo el backend persiste `position`, `finishOrder` y `points`. `scoreRace` permite que la previsualización y el guardado usen el mismo `Math.floor` y el mismo cálculo de descartes.

La migración `20261210030000_shared_race_positions` sustituye la unicidad de posición por la de orden visual. Copia cada puesto anterior a `finishOrder` y conserva las demás columnas, claves y puntuaciones enteras. `GET /api/competition` informa si el esquema admite empates. La lectura y las llegadas con puestos únicos siguen disponibles con el esquema anterior.

`GET /api/competition` presenta cortes de carrera en orden de calendario y cortes de ronda cuando hay datos. Un corte de ronda lleva `partial` si falta alguna carrera de esa ronda o de una anterior. Las clasificaciones finales del archivo conservan sus puntuaciones oficiales.

`standingComparison` busca la referencia anterior por tipo de corte. `PositionChangeIndicator` muestra la diferencia de posiciones por ID para pilotos y escuderías. `DriverStandings` y `TeamStandings` comparten esa lógica en tablas completas y compactas. `ActiveCupDashboard` compone Inicio y Resumen de la Copa activa con el calendario, el progreso y los ganadores de la API. Las tablas se apilan en pantallas estrechas.

Las victorias individuales y los galardones se derivan de todos los P1. La victoria de constructores se deduplica por escudería y carrera. Los podios usan la posición deportiva hasta P3. El doblete requiere que ambos pilotos de una escudería ocupen exclusivamente las dos primeras plazas de llegada. [Verificación](validation/race-ties.md).

`TeamSelectionCard` reutiliza los logos y los minimapas para mostrar las alineaciones. `DeleteCupDialog` concentra las confirmaciones y los recuentos de la edición. `RulesPage` compila [el Reglamento](reglamento.md) como contenido local de la aplicación.

## Gráficos de pilotos

`Driver` tiene tres rutas opcionales, `portraitPath`, `rankingIconPath` y `minimapIconPath`. El seed coteja el manifiesto `assets/characters.json` con el árbol de archivos y completa las rutas disponibles. Las fichas usan estas rutas a través de Express, tanto en desarrollo como desde el build servido con `vite preview`.

`DriverImage` usa la variante solicitada, prueba otra imagen del mismo piloto si falla, y luego consulta el `iconPath` anterior. Si se agotan las rutas, muestra una silueta accesible. La matriz de archivos está en el [reporte de importación](import-report.md).

## Entorno local

El comando raíz compila el contrato compartido, aplica migraciones, ejecuta el seed idempotente e inicia los procesos de desarrollo. SQLite vive en un archivo local. Las pruebas de API crean una base temporal a partir de la misma migración. [Documentación de SQLite en Prisma](https://www.prisma.io/docs/orm/core-concepts/supported-databases/sqlite).
