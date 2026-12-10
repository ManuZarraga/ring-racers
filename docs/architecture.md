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

## Entidades e integridad

| Entidades                                                                    | Relaciones                                                                                                                                                                                   |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Driver`, `Team`                                                             | Identidad, estado activo y recursos visuales.                                                                                                                                                |
| `Cup`, `CupTeam`, `CupEntry`                                                 | Una copa inscribe escuderías y vincula cada piloto a una escudería. La misma identidad de piloto puede participar en nuevas copas con equipos distintos.                                     |
| `ScoringSystem`, `ScoringPosition`                                           | La copa referencia una escala de posiciones configurable por datos. La escala de inicio guarda las diez posiciones con puntos. La ausencia de posición representa cero para el motor futuro. |
| `Round`, `Race`, `Track`                                                     | Una ronda pertenece a una copa. Cada carrera pertenece a una ronda y tiene circuito. La numeración se acota a su padre.                                                                      |
| `Result`                                                                     | La clave compuesta vincula carrera y participación de la misma copa y restringe cambios de equipo cuando existen resultados. Se exige un único piloto y una única posición por carrera.      |
| `HistoricalDriverStanding`, `HistoricalTeamStanding`, `HistoricalRoundScore` | Clasificaciones oficiales y subtotales de archivo con procedencia. Admiten empates y pueden existir con cobertura parcial o ausente de carreras.                                             |
| `AwardType`, `HistoricalAward`                                               | Un circuito puede tener un tipo de galardón. El archivo permite atribuir un galardón a un piloto o equipo, con copa opcional y clave de origen única.                                        |

Los campos `recordedName` admiten la denominación histórica del participante en la copa. Las claves foráneas restringen borrados y actualizaciones referenciados. Los `CHECK` de la migración hacen cumplir estados de copa, posiciones positivas y un destinatario por galardón.

En `RESULTS`, el backend calcula las clasificaciones al leer resultados y deriva las victorias emblemáticas y los dobletes. En `OFFICIAL_ARCHIVE`, los puntos por ronda permiten reconstruir los cortes. Los resultados finales usan los standings oficiales. `HistoricalRaceWinner` conserva ganadores parciales con procedencia y circuito opcional. `HistoricalTeamDoubleFinish` conserva recuentos por Copa.

`TeamLineup` vincula el catálogo actual y `CupEntry` conserva la participación histórica. `GameCup` guarda el orden de la rotación y `Round` conserva el nombre que tenía cada Cup al programarla. El índice parcial de SQLite admite una Copa en curso. Las posiciones empatadas comparten rango.

## Gráficos de pilotos

`Driver` tiene tres rutas opcionales, `portraitPath`, `rankingIconPath` y `minimapIconPath`. El seed coteja el manifiesto `assets/characters.json` con el árbol de archivos y completa las rutas disponibles. Las fichas usan estas rutas a través de Express, tanto en desarrollo como desde el build servido con `vite preview`.

`DriverImage` usa la variante solicitada, prueba otra imagen del mismo piloto si falla, y luego consulta el `iconPath` anterior. Si se agotan las rutas, muestra una silueta accesible. La matriz de archivos está en el [reporte de importación](import-report.md).

## Entorno local

El comando raíz compila el contrato compartido, aplica migraciones, ejecuta el seed idempotente e inicia los procesos de desarrollo. SQLite vive en un archivo local. Las pruebas de API crean una base temporal a partir de la misma migración. [Documentación de SQLite en Prisma](https://www.prisma.io/docs/orm/core-concepts/supported-databases/sqlite).
