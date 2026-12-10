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

- En **Copas**, abrí una edición para consultar su resumen, standings por ronda o carrera registrada, ganadores y estadísticas.
- En **Administración**, elegí **Crear Copa 9**, confirmá los participantes, revisá las cinco Cups sugeridas y configurá las carreras. Guardá la Copa como pendiente e iniciá la competición cuando su calendario esté completo.
- En la Copa en curso, ordená los pilotos por llegada con arrastre, teclado o botones. Los puntos, clasificaciones y estadísticas se calculan al guardar. Podés corregir o retirar un resultado mientras la Copa esté en curso.
- Cuando todas las carreras estén completas, revisá los standings y confirmá el cierre. Si hay empate en el podio, confirmá que se conserve. Las posiciones empatadas siguen visibles en Historia.

- [Descripción del proyecto](docs/project-overview.md)
- [Arquitectura y modelo](docs/architecture.md)
- [Auditoría del Excel](docs/excel-analysis.md)
- [Hoja de ruta](docs/roadmap.md)
- [Decisiones](docs/decisions.md)
- [Contexto para futuras sesiones](AGENTS.md)
