# Ring Racers Championship

Portal deportivo y herramienta local para administrar un campeonato personalizado de Dr. Robotnik’s Ring Racers. El objetivo es pasar de la carga manual en Excel a una gestión reproducible de participantes, carreras, puntuación, clasificaciones y palmarés.

El público inicial es quien organiza el campeonato. La experiencia en español usa estética de automovilismo, tema oscuro, recursos gráficos del proyecto y navegación adaptada a escritorio y móvil.

## Fundación

- Nueve secciones en la navegación principal. Inicio y Copa en curso consultan el estado de SQLite a través de la API.
- Catálogo de los cuatro circuitos emblemáticos especificados, con imágenes del workspace. Las páginas pendientes indican su disponibilidad.
- Modelo relacional y migración inicial para conservar la relación entre pilotos, escuderías, copas y resultados.
- Auditoría del Excel original con discrepancias documentadas y propuesta de importación.

La única regla deportiva del reglamento original que toma la aplicación es la escala de puntos por llegada. Las fases siguientes incorporarán la gestión de participantes, el calendario, las clasificaciones derivadas y el palmarés. El archivo histórico es una fuente de migración por única vez, con simulación reproducible.

Consulta [la puesta en marcha](../README.md), [la auditoría del libro](excel-analysis.md) y [la hoja de ruta](roadmap.md).
