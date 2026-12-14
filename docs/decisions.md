# Decisiones de arquitectura y producto

| Decisión aplicada                                            | Motivo                                                                                                                                                                                   |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspaces npm con contratos Zod compilados                  | Un lockfile, dependencias coordinadas y un límite explícito entre la API y la interfaz.                                                                                                  |
| Prisma con migraciones versionadas y SQLite local            | Reproducción de esquema e integridad relacional sin servicios externos.                                                                                                                  |
| Clasificación histórica separada y con procedencia           | Las ocho copas aportan agregados útiles y faltan las llegadas individuales para una reconstrucción completa.                                                                             |
| Escala de puntos por copa y escudería fija por participación | Permite cambiar de sistema y de equipo entre copas sin cambiar el historial. La escala aplicada debe conservarse cuando una copa ya tiene resultados.                                    |
| React Query para el servidor y estado local para controles   | Las mutaciones invalidan las vistas derivadas. Los borradores de formulario y la navegación mantienen su estado en el cliente.                                                           |
| Logos e imágenes desde `assets/`                             | Los componentes pueden resolver sus recursos sin duplicar el catálogo. La imagen local `RR_CityEscape_PICTURE.png` se muestra con la etiqueta City Scape usada en el encargo y el Excel. |
| Seed desde el catálogo de Ring Racers 2.4 y escala local     | La rotación usa 30 Cups con 149 carreras ordenadas. El manifiesto histórico conserva su propia fuente y los circuitos emblemáticos conservan sus identidades.                            |

En este entorno Windows, Prisma 7.10.1 pudo aplicar la migración cuando el archivo SQLite ya existía. El arranque abre el archivo con el adaptador local antes de aplicar migraciones. Se fija Effect 3.22.6 dentro del CLI de Prisma para resolver la alerta de su versión transitiva original.

## Decisiones del campeonato funcional

- Las ocho Copas históricas están finalizadas con `OFFICIAL_ARCHIVE`. El manifiesto conserva la huella del libro y referencias a celdas y dibujos.
- Bark conserva 458 puntos en Copa 6 y Dr. Robotnik es la identidad canónica. Los cinco galardones históricos quedan vinculados a su piloto y circuito confirmado.
- La rotación propone cinco Cups. El usuario puede cambiar la Cup de una ronda y el servidor materializa su secuencia de carreras Race al guardar. Egg Cup aporta cuatro carreras y las otras Cups de la rotación aportan cinco.
- El calendario es editable mientras la Copa está pendiente. Al iniciarla se conservan las carreras materializadas. La reparación automática se limita a pendientes con calendario vacío y las modificaciones antiguas incompatibles requieren confirmación y respaldo. Los headers históricos se asocian por Cup y no asignan pistas a victorias sin evidencia.
- Para cerrar una Copa se requieren resultados completos. Las posiciones empatadas comparten rango. El cierre con empate en el podio exige confirmación y conserva esos puestos sin adjudicar en el palmarés.
- Sólo puede haber una Copa en curso. Sus resultados se pueden corregir antes del cierre. Las alineaciones generales se gestionan por separado en `TeamLineup`.
- El respaldo utiliza `VACUUM INTO` de SQLite y se guarda en `backups/`. La importación escribe en una transacción y protege Copas de otro origen.
- Para crear una Copa se usan los dos pilotos activos de cada una de las siete escuderías seleccionadas. La selección inicial favorece a los equipos elegibles de la última Copa finalizada y se puede cambiar. La rotación ordinaria, la reserva y la dinastía siguen bajo gestión manual. [Reglamento](reglamento.md).
- La eliminación de Copas del portal requiere el nombre exacto y una confirmación adicional cuando están finalizadas. El archivo oficial queda protegido. Una eliminación libera el último número sólo si era el máximo. Las otras ediciones conservan su número y su ID.
- Las variaciones se calculan a partir de la posición anterior y actual por ID. Los pilotos o escuderías empatados tienen el mismo rango, incluso si el orden visual difiere. La comparación final usa la ronda anterior a la última.
- Inicio concentra progreso, última y próxima carrera y las primeras cinco filas por categoría. Resumen de la Copa activa muestra el progreso por ronda, los ganadores P1 y las inscripciones completas. Se reutilizan los sprites, logos y la imagen panorámica existentes.
- En los empates de carrera, los puntos de las plazas ocupadas se promedian con `Math.floor`. La diferencia se descarta y el sistema conserva enteros. El rango deportivo salta las plazas ocupadas y el campo `finishOrder` guarda el orden visual. El editor mantiene a los pilotos ligados a su grupo y pide separarlos para mover uno individualmente.
- Los reconocimientos se calculan al leer resultados. Cada P1 recibe su victoria y su galardón emblemático, cada escudería gana una sola vez por carrera y los podios se adjudican hasta P3. Un doblete exige ocupar en exclusiva las dos primeras plazas. La puntuación de constructores sigue siendo la suma de los pilotos.
- La migración de posiciones compartidas se verificó en SQLite temporal y luego se aplicó a la base oficial con autorización y respaldo verificado. La aplicación admite consultas y cargas de posiciones únicas en copias que todavía usan el esquema anterior. [Reconciliación](validation/race-ties.md).

La auditoría contiene anclas y controles por copa. [Análisis del Excel](excel-analysis.md).

## Administración emblemática

- La configuración se vincula por ID de pista. Los nombres de presentación y las imágenes de la galería se editan fuera del calendario. La activación inicial reconoce los seis `mapId` existentes.
- Las llegadas completas generan un galardón por P1, incluidas las victorias compartidas. La recuperación requiere la relación verificable entre carrera, circuito y piloto. Los ganadores de archivo sin circuito o sin edición mantienen su alcance original.
- Las correcciones y anulaciones guardan una referencia estable y un registro de cambios. Una anulación automática permanece al volver a guardar su llegada. Una corrección permanece aunque cambie el resultado que la originó. Sólo se restaura un galardón automático si su P1 original sigue reconocido.
- Las imágenes administrativas viven en SQLite por huella. El mismo respaldo incluye datos e imágenes. Las referencias viejas se pueden conservar para restauración sin afectar a otra pista que comparta el recurso. Los assets originales quedan en el repositorio.
