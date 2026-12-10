# Arquitectura

| Workspace | Responsabilidad                                                                                                                                                      |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `client`  | React, React Router, TanStack Query, Lucide y SCSS Modules. Las páginas componen el layout y las funciones por dominio.                                              |
| `server`  | Express y Prisma 7 con el adaptador local de SQLite. Las rutas exponen DTO, el acceso a datos vive en repositorios y la inicialización transaccional en un servicio. |
| `shared`  | Esquemas Zod que validan los contratos HTTP y tipos inferidos para los dos consumidores.                                                                             |

El cliente usa una ruta relativa `/api`. Vite redirige `/api` y `/assets` a Express en loopback. El servidor publica el directorio `assets/` existente y Vite reserva `/bundles` para su compilación. Los endpoints futuros con mutaciones compartirán el manejo de errores, el punto de validación de entradas y el lugar para instalar middleware de autenticación en el router.

| Lectura                      | Respuesta inicial                                                     |
| ---------------------------- | --------------------------------------------------------------------- |
| `GET /api/health`            | Estado de la API tras comprobar que SQLite tiene el esquema de copas. |
| `GET /api/dashboard`         | Número y nombre de la copa en curso, o `activeCup: null`.             |
| `GET /api/tracks/emblematic` | Identificadores, nombres e imágenes de los circuitos emblemáticos.    |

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

Para las copas cuyo origen es `RESULTS`, las clasificaciones se calcularán al leer resultados. Para `OFFICIAL_ARCHIVE`, se usará el archivo oficial. Futuras victorias emblemáticas se derivarán de la posición 1 y la asociación del circuito en la misma consulta de palmarés, con una sola victoria por carrera. Los podios de copas finalizadas se derivarán de las clasificaciones correspondientes.

## Entorno local

El comando raíz compila el contrato compartido, aplica migraciones, ejecuta el seed idempotente e inicia los procesos de desarrollo. SQLite vive en un archivo local. Las pruebas de API crean una base temporal a partir de la misma migración. [Documentación de SQLite en Prisma](https://www.prisma.io/docs/orm/core-concepts/supported-databases/sqlite).
