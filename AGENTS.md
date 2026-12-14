# Ring Racers Championship

Aplicación local para un campeonato personalizado de Dr. Robotnik’s Ring Racers. Mantiene campeonatos de pilotos y constructores, con participaciones por copa.

## Reglas del campeonato

- Del reglamento original del Excel se tomó la puntuación por posición. Del 1.º al 10.º corresponde `25, 18, 15, 12, 10, 8, 6, 4, 2, 1`. Desde el 11.º corresponde 0. El [reglamento vigente](docs/reglamento.md) se publica también en `/reglamento`. Las reglas de rotación ordinaria, reserva y dinastía se gestionan manualmente.
- Para nuevas carreras, calcula los puntos en el backend desde el sistema asociado a la copa. Deriva los standings y las victorias emblemáticas de los resultados. Usa clasificaciones oficiales separadas para las copas históricas incompletas.
- Conserva los empates por puntuación. El orden visual estable no adjudica un desempate.
- Desde la Copa 9, las posiciones compartidas de carrera usan el rango deportivo `1, 1, 3`. Suma los puntos de los puestos ocupados, divide por el tamaño del grupo con `Math.floor` y descarta la diferencia. Conserva sólo enteros y asigna los puntos desde el backend usando `scoreRace` en `shared` también para la previsualización.
- Todo P1 recibe una victoria y el galardón emblemático correspondiente. Cada escudería recibe como máximo una victoria por carrera, y hay doblete si sus dos pilotos ocupan exclusivamente las dos primeras plazas. Todos los pilotos con posición oficial 1, 2 o 3 reciben podio.
- El catálogo de circuitos emblemáticos se administra en SQLite. Todos los P1 oficiales de un circuito activo reciben un galardón sin puntos adicionales. El retiro conserva los galardones vigentes. Las correcciones y anulaciones se auditan por separado de los resultados deportivos.
- La escudería del resultado queda vinculada a la participación de esa Copa. Cada Copa consta de cinco rondas. Administración permite cambiar las Cups sugeridas, y el backend genera las carreras ordenadas desde `GameCupTrack`.
- Conserva 458 puntos para Bark en Copa 6 y usa Dr. Robotnik como identidad canónica. RONDA P1 guarda victorias por carrera y PODIOS 1-2 guarda dobletes de escudería. Los pictogramas de eliminación quedan fuera de la competición.
- Usa la rotación de seis bloques de `server/src/services/competition/catalog.ts`. `TeamLineup` representa la alineación actual y `CupEntry` y `CupTeam` conservan las inscripciones de cada edición. El archivo oficial es de sólo lectura en la API.
- Mantén las 30 Cups y los 149 circuitos Race de Ring Racers 2.4 en `server/prisma/game-cups-manifest.json`. Vincula los Map ID de los circuitos emblemáticos a las filas existentes. Conserva los 31 PNG originales y su mapeo explícito. Lost & Found queda fuera del calendario. [Catálogo](docs/game-cup-catalog.md).
- Conserva los calendarios efectivos de las Copas iniciadas, finalizadas y archivadas. Completa automáticamente las pendientes sin carreras y usa un respaldo antes de regenerar calendarios pendientes incompatibles. Los headers de Cups históricas sirven de referencia visual y no aportan resultados.
- Exige siete escuderías activas con dos pilotos activos distintos de su alineación vigente. Revalida antes de iniciar. Un cambio de catálogo que afecte una Copa pendiente requiere revisar y guardar sus inscripciones.
- Permite eliminar las Copas creadas en el portal con nombre exacto, confirmación reforzada para finalizadas, respaldo SQLite y borrado transaccional. Protege `OFFICIAL_ARCHIVE`. Asigna números con `MAX(number) + 1` y conserva los números de las demás ediciones.
- Compara posiciones deportivas del mismo participante por ID. Usa la carrera disputada anterior para los cortes de carrera, la ronda anterior para los acumulados y la ronda 4 para la clasificación final. Identifica cortes parciales y deriva las variaciones al mostrar.

## Fuentes y desarrollo

- Preserva intacto el Excel en `reference/` y consulta [su auditoría](docs/excel-analysis.md) para decisiones históricas. Cualquier dato incorporado debe tener respaldo en el libro, en una carga del usuario o en el encargo. Mantén nombres originales y procedencia al importar. Usa simulación y reporte antes de escribir.
- El repositorio usa npm workspaces. `client/` aloja React y Vite, `server/` Express y Prisma SQLite, y `shared/` los contratos Zod.
- Nombra archivos, variables, componentes y funciones en inglés. Escribe la interfaz en español. Usa SCSS Modules, las fuentes locales y los recursos disponibles en `assets/`.
- Usa `DriverImage` con `portrait` para tarjetas de pilotos, perfiles, campeones, Historia, Palmarés y ganadores destacados. Usa `ranking` para standings, resultados y carga de llegadas. Usa `minimap` para selección de escuderías, RONDA P1, secuencias de ganadores y gráficos. En los standings de pilotos, presenta posición, logo de escudería, icono de clasificación, nombre y puntos.
- Aplica cambios relacionales mediante migraciones Prisma. Conserva las restricciones `CHECK` y claves foráneas si una migración reconstruye tablas SQLite. Usa transacciones para mutaciones que afectan a varias filas.
- La migración `20261210030000_shared_race_positions` se aplicó a la base oficial con autorización explícita y respaldo verificado. Conserva las pruebas de carga en SQLite temporal. El arranque raíz `npm run dev` ejecuta migraciones pendientes y el seed.
- La migración `20261214000000_emblematic_track_administration` y la activación de las seis pistas se aplicaron a la base oficial el 14 de diciembre de 2026 con autorización y respaldo verificado. Las imágenes cargadas desde Administración están dentro de SQLite. Los PNG originales siguen en `assets/tracks/`. [Verificación](docs/validation/emblematic-tracks.md).
- Validación de entrega mediante `npm run build`, `npm test`, `npm run lint` y `npm run format:check`. Las pruebas con escritura usan SQLite temporal.
- Sigue el alcance que autorice el usuario. Consulta [la arquitectura](docs/architecture.md), [las decisiones](docs/decisions.md) y [la hoja de ruta](docs/roadmap.md) antes de comenzar otra fase.
