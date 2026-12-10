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

## Alcance actual

La Fase 1 entrega el inicio conectado, las nueve rutas, el catálogo emblemático y el modelo relacional. La creación de copas y la carga de resultados se incorporan en sus fases. La base inicial contiene sólo la escala autorizada y los cuatro circuitos emblemáticos.

- [Descripción del proyecto](docs/project-overview.md)
- [Arquitectura y modelo](docs/architecture.md)
- [Auditoría del Excel](docs/excel-analysis.md)
- [Hoja de ruta](docs/roadmap.md)
- [Decisiones](docs/decisions.md)
- [Contexto para futuras sesiones](AGENTS.md)
