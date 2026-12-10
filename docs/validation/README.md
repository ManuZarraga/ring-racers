# Validación de Administración y Copa en curso

La compilación de producción se abrió en Microsoft Edge con Express y SQLite locales. Para el flujo deportivo se usó una copia SQLite temporal del archivo oficial. El flujo verificó una Copa pendiente, dos carreras registradas, el avance a la segunda ronda y la eliminación con respaldo. Una segunda ejecución del calendario verificó el corte de Ronda 2, el cierre, la publicación en Historia y Palmarés y la confirmación reforzada para eliminar la Copa finalizada.

Se probaron Inicio y Copa en curso en 1366 × 768, 1920 × 1080 y 2560 × 1440 con tres columnas, a 1024 píxeles de ancho con dos columnas y a 320 y 390 píxeles en disposición vertical. Las páginas se mantuvieron sin desplazamiento horizontal global.

1. [Inicio sin Copa activa](01-inicio-sin-copa.png)
2. [Creación de Copa 9](02-crear-copa-9.png)
3. [Selección de siete escuderías y catorce pilotos](03-siete-escuderias.png)
4. [Copa 9 recién iniciada](04-copa-9-iniciada.png)
5. [Inicio después de completar la primera ronda](05-inicio-tras-ronda-1.png)
6. [Copa en curso después de completar la primera ronda](06-copa-en-curso-tras-ronda-1.png)
7. [Standings oficiales de Copa 8, Ronda 2](07-copa-8-ronda-2.png)
8. [Reglamento](08-reglamento.png)
9. [Diálogo de eliminación](09-eliminar-copa.png)

Supertest comprueba la protección del archivo oficial, las confirmaciones de eliminación, la integridad de los respaldos, el cupo y las alineaciones activas, la revalidación al iniciar y la reutilización de la numeración. El conjunto también verifica la puntuación, los empates históricos de Copa 8, los cortes parciales y el recálculo al corregir o borrar resultados. Vitest y Testing Library cubren la selección, las tablas, el avance de ronda y la navegación a Reglamento.

Pasaron `npm run build`, `npm test` (13 pruebas de servidor y 15 de cliente), `npm run lint` y `npm run format:check`. Las huellas SHA-256 del Excel y de la base principal coincidieron antes y después de la verificación.

Las capturas 5 y 6 se contrastaron con `reference/active-cup-dashboard-reference.png` para ajustar el banner, la tarjeta de Copa, las tablas y la fila de ganadores P1. La aplicación muestra el calendario, la puntuación y los ganadores de la copia de prueba y usa el arte original incluido en el catálogo.
