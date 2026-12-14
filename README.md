# Ring Racers Championship

Aplicación local en español para gestionar un campeonato personalizado de Dr. Robotnik’s Ring Racers.

## Instalación y desarrollo

Requiere Node.js 22.14 o superior dentro de la rama 22, o Node.js 24 LTS, y npm 10 o superior. Desde la raíz del repositorio, ejecutá:

```bash
npm ci
npm run dev
```

Abrí [el campeonato](http://127.0.0.1:5173). El mismo comando prepara SQLite y arranca el frontend y la API. El puerto predeterminado de la API es 4000. [Estado de la API](http://127.0.0.1:4000/api/health).

Los valores predeterminados permiten arrancar directamente. Para personalizarlos, copiá `.env.example` a `.env` en la raíz y ajustá `PORT` o `DATABASE_URL`. Las rutas relativas de SQLite se interpretan desde `server/`. El archivo predeterminado es `server/prisma/championship.db`. En PowerShell, usá `npm.cmd ci` y `npm.cmd run dev` si la política local bloquea `npm.ps1`.

## Verificación

| Comando                | Uso                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------ |
| `npm run build`        | Genera los tipos de Prisma, compila Express y produce el build de Vite.              |
| `npm test`             | Ejecuta las pruebas de API, integridad relacional y navegación.                      |
| `npm run lint`         | Revisa el código con ESLint.                                                         |
| `npm run format:check` | Verifica el formato con Prettier.                                                    |
| `npm run db:setup`     | Aplica migraciones pendientes y carga la configuración inicial de forma idempotente. |

## Catálogo gráfico

La sección Pilotos muestra los 26 pilotos y sus fichas gráficas. `npm run db:setup` aplica la migración y asocia los sprites del manifiesto `assets/characters.json`. Para obtener la matriz de disponibilidad, ejecutá `npm run --silent audit:driver-assets`. [Reporte de importación](docs/import-report.md).

## Carga del archivo histórico

La base local de este workspace ya contiene las ocho Copas. Para preparar otra base, ejecutá desde la raíz:

```bash
npm run db:setup
npm run import:history:dry-run
npm run import:history
```

La simulación verifica la huella del Excel y muestra el recuento por Copa. El comando de escritura crea una copia consistente de SQLite en `backups/`, aplica la carga en una transacción y omite las Copas ya importadas desde el mismo libro. Si una numeración corresponde a una Copa de otro origen, la transacción se revierte. [Reporte de importación](docs/import-report.md).

Para abrir un respaldo, detené los procesos, copiá el archivo a un nombre de trabajo nuevo y apuntá `DATABASE_URL` a esa copia. Por ejemplo, si copiás a `server/prisma/restored.db`, usá `file:./prisma/restored.db` en `.env`. Luego arrancá con `npm run dev`.

## Operar el campeonato

- En **Copas**, abrí una edición para consultar su resumen, standings por ronda o carrera registrada, variaciones, ganadores y estadísticas. Los empates comparten posición.
- En **Administración**, elegí **Crear Copa 9**, seleccioná siete escuderías con dos pilotos activos cada una y confirmá las cinco Cups del calendario. Podés cambiarlas desde sus headers. Al guardar, el servidor incorpora automáticamente sus carreras en el orden del juego. La Copa 9 con Lightning, Flame, Super, Egg y Goggles queda lista para iniciar con 24 carreras. Si cambian las alineaciones antes de iniciar, revisá y guardá las inscripciones.
- Al preparar SQLite, el seed completa las Copas pendientes con cinco Cups válidas y calendario vacío. Si una Copa pendiente conserva carreras incompatibles, su administración ofrece **Regenerar calendario**. Ambas reparaciones guardan un respaldo local. [Catálogo de Cups y circuitos](docs/game-cup-catalog.md).
- Desde **Inicio** y **Copa en curso** podés seguir el progreso y abrir la carga de resultados. Ordená los pilotos por llegada con arrastre, teclado o botones. Los puntos, clasificaciones y estadísticas se calculan al guardar. Podés corregir o retirar un resultado mientras la Copa esté en curso.
- Para un empate oficial, activá **=** entre filas consecutivas. Podés unir varios pilotos, separar un grupo por cualquiera de sus límites y ver el reparto antes de guardar. Para mover individualmente a un piloto empatado, primero separalo del grupo. Los demás pilotos pueden pasar por delante o por detrás del grupo completo.
- Cuando todas las carreras estén completas, revisá los standings y confirmá el cierre. Si hay empate en el podio, confirmá que se conserve. Las posiciones empatadas siguen visibles en Historia.
- Para eliminar una Copa creada en el portal, abrí su administración y escribí el nombre exacto en **Eliminar Copa**. Si está finalizada, confirmá también la pérdida de sus datos históricos. El servidor guarda un respaldo en `backups/` antes de borrar. Las ocho Copas oficiales están protegidas. El número de la próxima Copa se calcula a partir de la mayor edición que siga registrada.
- En **Reglamento**, consultá la puntuación, la estructura de las Copas y las reglas deportivas de rotación y reserva que se gestionan manualmente. [Reglamento vigente](docs/reglamento.md).

## Activación de los empates de carrera

La migración `20261210030000_shared_race_positions` habilita el guardado de empates. Ya se aplicó a la base oficial mediante `prisma migrate deploy` con autorización y respaldo verificado. El arranque raíz `npm run dev` aplica migraciones pendientes y ejecuta el seed. [Respaldo, reconciliación y verificación](docs/validation/race-ties.md).

## Circuitos emblemáticos

En **Administración → Circuitos emblemáticos**, elegí una pista existente del catálogo general, ajustá su nombre de presentación y cargá una imagen PNG, JPEG o WebP de hasta 10 MB. La vista previa de recuperación lista las llegadas completas y los galardones que se incorporarán. Editar, retirar y reactivar conservan la identidad en el calendario. **Gestionar ganadores** permite añadir registros con evidencia, corregirlos, anularlos y restaurarlos con un motivo auditado.

Las imágenes cargadas se guardan dentro de SQLite. Usá un respaldo consistente de la base para recuperar esas imágenes junto con la configuración y sus galardones. Conservá además el directorio del proyecto `assets/tracks/`, que contiene los PNG originales referenciados por ruta. Para restaurar, abrí una copia nueva del respaldo con `DATABASE_URL` y conservá esos recursos en el proyecto.

La base oficial ya tiene los diez circuitos activos. La ampliación se aplicó por separado mediante `prisma migrate deploy` y el activador de circuitos. Conservá las pruebas de edición y carga en copias temporales de SQLite. [Activación y comprobaciones](docs/validation/emblematic-tracks.md).

- [Descripción del proyecto](docs/project-overview.md)
- [Arquitectura y modelo](docs/architecture.md)
- [Auditoría del Excel](docs/excel-analysis.md)
- [Hoja de ruta](docs/roadmap.md)
- [Decisiones](docs/decisions.md)
- [Validación del panel y Administración](docs/validation/README.md)
- [Validación del calendario automático](docs/validation/calendar.md)
- [Contexto para futuras sesiones](AGENTS.md)
