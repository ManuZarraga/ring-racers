# Ring Racers Championship

Aplicación local para un campeonato personalizado de Dr. Robotnik’s Ring Racers. Mantiene campeonatos de pilotos y constructores, con participaciones por copa.

## Reglas del campeonato

- La única regla aplicable del reglamento original es la puntuación por posición. Del 1.º al 10.º corresponde `25, 18, 15, 12, 10, 8, 6, 4, 2, 1`. Desde el 11.º corresponde 0.
- Para nuevas carreras, calcula los puntos en el backend desde el sistema asociado a la copa. Deriva los standings y las victorias emblemáticas de los resultados. Usa clasificaciones oficiales separadas para las copas históricas incompletas.
- Conserva los empates por puntuación. El orden visual estable no adjudica un desempate.
- Las victorias en City Scape, Las Vegas, Death Egg y Speed Highway tienen galardones sin puntos adicionales. Permite configurar otros circuitos en fases posteriores.
- La escudería del resultado queda vinculada a la participación de esa copa. Cada Copa consta de cinco rondas. Los circuitos y la cantidad de carreras por ronda se eligen en Administración.
- Conserva 458 puntos para Bark en Copa 6 y usa Dr. Robotnik como identidad canónica. RONDA P1 guarda victorias por carrera y PODIOS 1-2 guarda dobletes de escudería. Los pictogramas de eliminación quedan fuera de la competición.
- Usa la rotación de seis bloques de `server/src/services/competition/catalog.ts`. `TeamLineup` representa la alineación actual y `CupEntry` y `CupTeam` conservan las inscripciones de cada edición. El archivo oficial es de sólo lectura en la API.

## Fuentes y desarrollo

- Preserva intacto el Excel en `reference/` y consulta [su auditoría](docs/excel-analysis.md) para decisiones históricas. Cualquier dato incorporado debe tener respaldo en el libro, en una carga del usuario o en el encargo. Mantén nombres originales y procedencia al importar. Usa simulación y reporte antes de escribir.
- El repositorio usa npm workspaces. `client/` aloja React y Vite, `server/` Express y Prisma SQLite, y `shared/` los contratos Zod.
- Nombra archivos, variables, componentes y funciones en inglés. Escribe la interfaz en español. Usa SCSS Modules, las fuentes locales y los recursos disponibles en `assets/`.
- Usa `DriverImage` con `portrait` para tarjetas, perfiles, alineaciones, campeones, Historia y Palmarés. Usa `ranking` para standings, resultados y carga de llegadas. Usa `minimap` para RONDA P1, secuencias de ganadores y gráficos. En los standings de pilotos, presenta posición, logo de escudería, icono de clasificación, nombre y puntos.
- Aplica cambios relacionales mediante migraciones Prisma. Conserva las restricciones `CHECK` y claves foráneas si una migración reconstruye tablas SQLite. Usa transacciones para mutaciones que afectan a varias filas.
- Validación de entrega mediante `npm run build`, `npm test`, `npm run lint` y `npm run format:check`. Las pruebas con escritura usan SQLite temporal.
- Sigue el alcance que autorice el usuario. Consulta [la arquitectura](docs/architecture.md), [las decisiones](docs/decisions.md) y [la hoja de ruta](docs/roadmap.md) antes de comenzar otra fase.
