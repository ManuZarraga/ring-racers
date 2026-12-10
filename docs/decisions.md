# Decisiones de arquitectura y producto

| Decisión aplicada                                            | Motivo                                                                                                                                                                                   |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspaces npm con contratos Zod compilados                  | Un lockfile, dependencias coordinadas y un límite explícito entre la API y la interfaz.                                                                                                  |
| Prisma con migraciones versionadas y SQLite local            | Reproducción de esquema e integridad relacional sin servicios externos.                                                                                                                  |
| Clasificación histórica separada y con procedencia           | Las ocho copas aportan agregados útiles y faltan las llegadas individuales para una reconstrucción completa.                                                                             |
| Escala de puntos por copa y escudería fija por participación | Permite cambiar de sistema y de equipo entre copas sin cambiar el historial. La escala aplicada debe conservarse cuando una copa ya tiene resultados.                                    |
| React Query para el servidor y estado local para el menú     | El estado de la Fase 1 se limita a respuestas HTTP y controles de UI. Zustand queda disponible para cuando exista estado global de cliente.                                              |
| Logos e imágenes desde `assets/`                             | Los componentes pueden resolver sus recursos sin duplicar el catálogo. La imagen local `RR_CityEscape_PICTURE.png` se muestra con la etiqueta City Scape usada en el encargo y el Excel. |
| Seed con cuatro circuitos y una escala                       | Ambos son datos expresamente definidos. El historial sigue pendiente de migración.                                                                                                       |
| Copa de mayor número si hubiera varias en curso              | Selección provisional de portada. La política operativa sobre simultaneidad se decidirá con la gestión de copas.                                                                         |

En este entorno Windows, Prisma 7.10.1 pudo aplicar la migración cuando el archivo SQLite ya existía. El arranque abre el archivo con el adaptador local antes de aplicar migraciones. Se fija Effect 3.22.6 dentro del CLI de Prisma para resolver la alerta de su versión transitiva original.

## Decisiones del campeonato funcional

- Las ocho Copas históricas están finalizadas con `OFFICIAL_ARCHIVE`. El manifiesto conserva la huella del libro y referencias a celdas y dibujos.
- Bark conserva 458 puntos en Copa 6 y Dr. Robotnik es la identidad canónica. Los cinco galardones históricos quedan vinculados a su piloto y circuito confirmado.
- La rotación propone cinco Cups. Los circuitos y el orden de las carreras los confirma el usuario antes de activar la Copa.
- Para cerrar una Copa se requieren resultados completos. Las posiciones empatadas comparten rango. El cierre con empate en el podio exige confirmación y conserva esos puestos sin adjudicar en el palmarés.
- Sólo puede haber una Copa en curso. Sus resultados se pueden corregir antes del cierre. Las alineaciones generales se gestionan por separado en `TeamLineup`.
- El respaldo utiliza `VACUUM INTO` de SQLite y se guarda en `backups/`. La importación escribe en una transacción y protege Copas de otro origen.

La auditoría contiene anclas y controles por copa. [Análisis del Excel](excel-analysis.md).
