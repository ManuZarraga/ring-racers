# Hoja de ruta

## Plan técnico de la Fase 1

1. Inventariar el workspace y auditar todas las hojas, combinaciones, fórmulas e imágenes del libro sin editarlo.
2. Contrastar cupos, subtotales, podios y evidencias gráficas. Registrar las discrepancias antes de diseñar la importación.
3. Crear los workspaces `client`, `server` y `shared`. Preparar TypeScript, herramientas de calidad, una API local con su contrato y el entorno SQLite.
4. Definir la primera migración, con claves foráneas que preserven la escudería de cada resultado. Cargar sólo la escala autorizada y el catálogo emblemático indicado.
5. Construir el layout responsive y las nueve rutas en español. Conectar el inicio al estado de la base y reutilizar los recursos de circuito disponibles.
6. Comprobar instalación limpia, aplicación de migraciones, seed, API, navegación y compilación. Verificar la huella del Excel.

## Plan previo al campeonato funcional

| Fase                    | Alcance                                                                                     | Verificación principal                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| 2. Pilotos y escuderías | CRUD, assets y perfiles con historial de participaciones.                                   | Desactivación con conservación del historial.                            |
| 3. Copas                | Participantes, asignación, rondas, circuitos, carreras y estado inicial.                    | Validación de participantes e integridad por copa.                       |
| 4. Competición          | Carga y corrección de resultados, drag and drop accesible, puntuación, standings y empates. | Mutaciones transaccionales, recálculo y pruebas de regresión.            |
| 5. Historia y palmarés  | Finalización, podios, campeones y galardones emblemáticos.                                  | Una corrección o eliminación actualiza el galardón derivado.             |
| 6. Migración histórica  | Importador reproducible, simulación, reporte y backup/restauración.                         | Reconciliación de fuentes y revisión de discrepancias antes de escribir. |
| 7. Pulido               | Estadísticas, gráficos, animaciones y assets definitivos.                                   | Evaluación responsive, accesibilidad y flujos completos.                 |

## Campeonato funcional

El catálogo y los perfiles, la creación de Copas, la carga de resultados y la consulta de Historia y Palmarés están conectados a SQLite. La base principal tiene ocho Copas de archivo y ofrece crear la Copa 9 desde Administración. Las pruebas de la Copa 9 usan una base temporal. [Reporte de importación](import-report.md).
