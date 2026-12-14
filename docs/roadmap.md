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

## Administración y seguimiento

La aplicación incorpora la eliminación segura de Copas propias, la selección de siete escuderías con sus alineaciones vigentes, variaciones de standings y el seguimiento deportivo de una Copa activa. El Reglamento está disponible en el portal. [Pruebas y capturas](validation/README.md).

La automatización de rotación ordinaria, reserva, sorteos y dinastía queda para un requerimiento específico. Los empates siguen compartiendo posición a la espera de un criterio deportivo oficial.

## Calendario automático

El calendario queda definido desde Ring Racers 2.4, con 30 Cups, 149 circuitos Race y sus headers locales. Administración configura las cinco Cups y el backend guarda sus carreras. Las Copas pendientes anteriores con calendario vacío se completan con respaldo previo y conservan sus inscripciones. [Catálogo](game-cup-catalog.md) · [Pruebas y capturas](validation/calendar.md).

## Empates de carrera

El artículo 9 y el editor permiten repartir puntos enteros entre pilotos empatados. Se verificaron la persistencia de la posición deportiva, el orden visual y los reconocimientos compartidos. El registro manual de empates quedó habilitado en la base oficial durante la Copa 9. [Verificación](validation/race-ties.md).

## Circuitos emblemáticos administrables

La ampliación de diez circuitos, la recuperación de galardones y la galería se verificaron en una copia de la Copa 10. La migración y la activación quedaron aplicadas a la base oficial, con dos galardones incorporados y las clasificaciones preservadas. [Verificación](validation/emblematic-tracks.md).
