# Ring Racers Championship

Portal deportivo y herramienta local para administrar un campeonato personalizado de Dr. Robotnik’s Ring Racers. El objetivo es pasar de la carga manual en Excel a una gestión reproducible de participantes, carreras, puntuación, clasificaciones y palmarés.

El público inicial es quien organiza el campeonato. La experiencia en español usa estética de automovilismo, tema oscuro, recursos gráficos del proyecto y navegación adaptada a escritorio y móvil.

## Campeonato funcional

- Nueve secciones en la navegación principal. Inicio y Copa en curso consultan el estado de SQLite a través de la API.
- Catálogo de pilotos, escuderías y circuitos emblemáticos con los recursos del proyecto.
- Ocho Copas de archivo con standings, cortes por ronda, ganadores recuperados, dobletes y podios.
- Creación de Copas, calendario editable, registro de llegadas, recálculo y finalización.
- Auditoría y carga reproducible del Excel con respaldo, simulación y reporte de procedencia.

La única regla deportiva del reglamento original que toma la aplicación es la escala de puntos por llegada. SQLite guarda las inscripciones de cada edición, sus resultados y el archivo oficial.

Consulta [la puesta en marcha](../README.md), [la auditoría del libro](excel-analysis.md) y [la hoja de ruta](roadmap.md).
