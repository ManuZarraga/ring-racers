# Validación del calendario automático

## Copa 9 de la base local

La migración `20261210020000_game_cup_calendar` se aplicó sobre un respaldo consistente de SQLite. El seed encontró la Copa 9 pendiente con cinco rondas configuradas, catorce pilotos y cero carreras. Sumó 24 carreras y conservó su ID, número, nombre, estado, escuderías, pilotos y Cups. El respaldo previo a la corrección está en `backups/` con el prefijo `before-repair-empty-calendars-`. El respaldo previo a la migración tiene el prefijo `before-game-cup-calendar-`.

| Ronda | Cup           | Carreras |
| ----: | ------------- | -------: |
|     1 | Lightning Cup |        5 |
|     2 | Flame Cup     |        5 |
|     3 | Super Cup     |        5 |
|     4 | Egg Cup       |        4 |
|     5 | Goggles Cup   |        5 |

La primera carrera es Metropolis Zone (`RR_Metropolis`). La comparación entre la base local y el respaldo confirmó que se conservaron las ocho Copas oficiales y sus rondas, inscripciones, ganadores, standings, dobletes y galardones. SQLite pasó `integrity_check` y `foreign_key_check`. El Excel conservó la huella SHA-256 `8ADE5DD3BC2E55A07BA97A14EB2B9BB4008C39AB5A17BD2D2E670D80E451A197`.

## Pruebas

Pasaron `npm run build`, `npm test` (15 pruebas de servidor y 17 de cliente), `npm run lint` y `npm run format:check`.

Las pruebas automatizadas cubrieron el seed repetido, el orden y la exclusión de arenas, los nombres originales de los PNG, el fallback textual, la alineación, el cambio de Cup, la reparación de calendarios, la protección del archivo oficial, los resultados y la reutilización del número 9.

En Edge se verificó que los 31 PNG se sirven en desarrollo y producción. Las cinco tarjetas quedaron en una fila a 1366, 1920 y 2560 píxeles de ancho, y el calendario se reorganizó a dos columnas a 390 y 320 píxeles. Se comprobó la carga de Metropolis Zone con arrastre, el avance automático a Frozen Production Zone, el progreso, los standings y la eliminación de la Copa de prueba. Las simulaciones usaron SQLite temporal. La Copa 9 local quedó pendiente y sin resultados.

## Capturas

1. [Creación y selección de participantes](calendar/01-crear-copa-9.png)
2. [Selector visual de Cups](calendar/02-selector-visual.png)
3. [Listado informativo de circuitos](calendar/03-circuitos-en-orden.png)
4. [Copa pendiente lista para iniciar](calendar/04-pendiente-lista.png)
5. [Editor de resultados en Metropolis Zone](calendar/05-editor-metropolis.png)
6. [Progreso de Copa 9 con los headers originales](calendar/06-progreso-copa-9.png)
7. [Rondas del archivo histórico](calendar/07-rondas-historicas.png)
