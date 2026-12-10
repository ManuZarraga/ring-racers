# Ring Racers Championship

Aplicación local para un campeonato personalizado de Dr. Robotnik’s Ring Racers. Mantiene campeonatos de pilotos y constructores, con participaciones por copa.

## Reglas del campeonato

- La única regla aplicable del reglamento original es la puntuación por posición. Del 1.º al 10.º corresponde `25, 18, 15, 12, 10, 8, 6, 4, 2, 1`. Desde el 11.º corresponde 0.
- Para nuevas carreras, calcula los puntos en el backend desde el sistema asociado a la copa. Deriva los standings y las victorias emblemáticas de los resultados. Usa clasificaciones oficiales separadas para las copas históricas incompletas.
- Conserva los empates por puntuación. El orden visual estable no adjudica un desempate.
- Las victorias en City Scape, Las Vegas, Death Egg y Speed Highway tienen galardones sin puntos adicionales. Permite configurar otros circuitos en fases posteriores.
- La escudería del resultado queda vinculada a la participación de esa copa. Las rondas y las carreras son colecciones de longitud variable.

## Fuentes y desarrollo

- Preserva intacto el Excel en `reference/` y consulta [su auditoría](docs/excel-analysis.md) para decisiones históricas. Cualquier dato incorporado debe tener respaldo en el libro, en una carga del usuario o en el encargo. Mantén nombres originales y procedencia al importar. Usa simulación y reporte antes de escribir.
- El repositorio usa npm workspaces. `client/` aloja React y Vite, `server/` Express y Prisma SQLite, y `shared/` los contratos Zod.
- Nombra archivos, variables, componentes y funciones en inglés. Escribe la interfaz en español. Usa SCSS Modules, las fuentes locales y los recursos disponibles en `assets/`.
- Aplica cambios relacionales mediante migraciones Prisma. Conserva las restricciones `CHECK` y claves foráneas si una migración reconstruye tablas SQLite. Usa transacciones para mutaciones que afectan a varias filas.
- Validación de entrega mediante `npm run build`, `npm test`, `npm run lint` y `npm run format:check`. Las pruebas con escritura usan SQLite temporal.
- Sigue el alcance que autorice el usuario. Consulta [la arquitectura](docs/architecture.md), [las decisiones](docs/decisions.md) y [la hoja de ruta](docs/roadmap.md) antes de comenzar otra fase.
